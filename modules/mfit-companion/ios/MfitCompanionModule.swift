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
