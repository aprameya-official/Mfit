import ActivityKit

@available(iOS 16.2, *)
struct MFITFoodAttributes: ActivityAttributes {
  struct ContentState: Codable, Hashable {
    var title: String
    var detail: String
  }
}
import ExpoModulesCore
import HealthKit
import WatchConnectivity
import WidgetKit

private final class Relay: NSObject, WCSessionDelegate {
  private var pending: [String: Any]?

  func publish(_ value: [String: Any]) {
    guard WCSession.isSupported() else { return }
    let session = WCSession.default
    pending = value
    if session.activationState == .activated {
      if session.isPaired && session.isWatchAppInstalled {
        do {
          try session.updateApplicationContext(value)
          pending = nil
        } catch { /* Retry the latest snapshot when the phone next updates. */ }
      }
    } else {
      session.delegate = self
      session.activate()
    }
  }

  func session(_ session: WCSession, activationDidCompleteWith state: WCSessionActivationState, error: Error?) {
    DispatchQueue.main.async {
      if state == .activated, let value = self.pending { self.publish(value) }
    }
  }
  func sessionWatchStateDidChange(_ session: WCSession) {
    DispatchQueue.main.async {
      if let value = self.pending { self.publish(value) }
    }
  }

  func sessionDidBecomeInactive(_ session: WCSession) {}
  func sessionDidDeactivate(_ session: WCSession) { session.activate() }
}

public class MfitCompanionModule: Module {
  private let health = HKHealthStore()
  private let relay = Relay()
  public func definition() -> ModuleDefinition {
    Name("MfitCompanion")
    AsyncFunction("publish") { (widget: String, watch: String) in
      let suite = UserDefaults(suiteName: "group." + (Bundle.main.bundleIdentifier ?? "") + ".today")
      if suite?.string(forKey: "plan") != widget {
        suite?.set(widget, forKey: "plan")
        WidgetCenter.shared.reloadTimelines(ofKind: "MfitToday")
      }
      self.relay.publish(["plan": watch])
    }.runOnQueue(.main)

    AsyncFunction("liveNutrition") { (title: String, detail: String, start: Bool, promise: Promise) in
      guard #available(iOS 16.2, *) else {
        promise.reject("LIVE", "Live Activities require iOS 16.2 or later.")
        return
      }
      Task {
        let existing = Activity<MFITFoodAttributes>.activities
        if title.isEmpty {
          for activity in existing { await activity.end(nil, dismissalPolicy: .immediate) }
          promise.resolve(false)
          return
        }
        let state = MFITFoodAttributes.ContentState(title: title, detail: detail)
        let content = ActivityContent(state: state, staleDate: Calendar.current.nextDate(after: Date(), matching: DateComponents(hour: 0), matchingPolicy: .nextTime))
        if let activity = existing.first {
          await activity.update(content)
          promise.resolve(true)
        } else if start && ActivityAuthorizationInfo().areActivitiesEnabled {
          do {
            _ = try Activity.request(attributes: MFITFoodAttributes(), content: content, pushType: nil)
            promise.resolve(true)
          } catch { promise.reject("LIVE", "Could not start Live Activity.") }
        } else { promise.resolve(false) }
      }
    }.runOnQueue(.main)

    AsyncFunction("publishFood") { (text: String) in
      let suite = UserDefaults(suiteName: "group." + (Bundle.main.bundleIdentifier ?? "") + ".today")
      if suite?.string(forKey: "nutrition") != text {
        suite?.set(text, forKey: "nutrition")
        WidgetCenter.shared.reloadTimelines(ofKind: "MfitFood")
      }
    }.runOnQueue(.main)

    AsyncFunction("requestActivity") { (promise: Promise) in
      guard HKHealthStore.isHealthDataAvailable(),
            let steps = HKQuantityType.quantityType(forIdentifier: .stepCount),
            let energy = HKQuantityType.quantityType(forIdentifier: .activeEnergyBurned) else {
        promise.reject("HEALTH", "Health data unavailable.")
        return
      }
      self.health.requestAuthorization(toShare: [], read: [steps, energy]) { ok, error in
        if ok && error == nil { promise.resolve(true) }
        else { promise.reject("HEALTH", "Could not request activity access.") }
      }
    }.runOnQueue(.main)

    AsyncFunction("dailyHealth") { (from: Double, to: Double, promise: Promise) in
      guard HKHealthStore.isHealthDataAvailable(), from < to, to - from <= 90000000 else {
        promise.reject("HEALTH", "Invalid activity window.")
        return
      }
      let predicate = HKQuery.predicateForSamples(withStart: Date(timeIntervalSince1970: from / 1000),
        end: Date(timeIntervalSince1970: to / 1000), options: .strictStartDate)
      let group = DispatchGroup()
      var values: [String: Double] = [:]
      let fields: [(HKQuantityTypeIdentifier, HKUnit, String)] = [
        (.stepCount, .count(), "steps"), (.activeEnergyBurned, .kilocalorie(), "energy")
      ]
      for (identifier, unit, key) in fields {
        guard let type = HKQuantityType.quantityType(forIdentifier: identifier) else { continue }
        group.enter()
        let query = HKStatisticsQuery(quantityType: type, quantitySamplePredicate: predicate,
                                      options: .cumulativeSum) { _, result, _ in
          let number = result?.sumQuantity()?.doubleValue(for: unit)
          DispatchQueue.main.async {
            if let number = number { values[key] = number.rounded() }
            group.leave()
          }
        }
        self.health.execute(query)
      }
      group.notify(queue: .main) { promise.resolve(values) }
    }

    AsyncFunction("healthStatus") { () -> String in
      guard HKHealthStore.isHealthDataAvailable() else { return "unavailable" }
      switch self.health.authorizationStatus(for: HKObjectType.workoutType()) {
      case .sharingAuthorized: return "allowed"
      case .sharingDenied: return "denied"
      default: return "undecided"
      }
    }

    AsyncFunction("authorizeHealth") { (promise: Promise) in
      guard HKHealthStore.isHealthDataAvailable() else {
        promise.resolve("unavailable")
        return
      }
      let workout = HKObjectType.workoutType()
      self.health.requestAuthorization(toShare: [workout], read: []) { ok, error in
        if error != nil || !ok {
          promise.reject("HEALTH", "Could not request permission to save workouts.")
          return
        }
        promise.resolve(self.health.authorizationStatus(for: workout) == .sharingAuthorized ? "allowed" : "denied")
      }
    }.runOnQueue(.main)

    AsyncFunction("saveWorkout") { (start: Double, seconds: Double, identifier: String, promise: Promise) in
      let workout = HKObjectType.workoutType()
      guard HKHealthStore.isHealthDataAvailable(), seconds > 0, seconds <= 86400 else {
        promise.reject("UNAVAILABLE", "Health is unavailable or this duration is invalid.")
        return
      }
      self.health.requestAuthorization(toShare: [workout], read: []) { ok, error in
        guard ok, self.health.authorizationStatus(for: workout) == .sharingAuthorized else {
          promise.reject("DENIED", "Allow MFIT to write workouts in Health.")
          return
        }
        let config = HKWorkoutConfiguration()
        config.activityType = .traditionalStrengthTraining
        config.locationType = .unknown
        let builder = HKWorkoutBuilder(healthStore: self.health, configuration: config, device: .local())
        let date = Date(timeIntervalSince1970: start / 1000)
        builder.beginCollection(withStart: date) { begun, _ in
          guard begun else { promise.reject("START", "Could not start workout export."); return }
          builder.addMetadata([HKMetadataKeySyncIdentifier: "mfit." + identifier, HKMetadataKeySyncVersion: 1]) { added, _ in
            guard added else { builder.discardWorkout(); promise.reject("ID", "Cannot identify workout."); return }
            builder.endCollection(withEnd: date.addingTimeInterval(seconds)) { ended, _ in
              guard ended else { builder.discardWorkout(); promise.reject("END", "Invalid workout dates."); return }
              builder.finishWorkout { saved, _ in
                guard saved != nil else { promise.reject("SAVE", "Check Health for an existing workout."); return }
                promise.resolve(true)
              }
            }
          }
        }
      }
    }
  }
}
