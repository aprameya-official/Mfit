import ActivityKit

@available(iOS 16.2, *)
struct MFITFoodAttributes: ActivityAttributes {
  struct ContentState: Codable, Hashable {
    var title: String
    var detail: String
  }
}
import SwiftUI
import WidgetKit

struct PlanEntry: TimelineEntry {
  let date: Date
  let title: String
  let detail: String
}

struct PlanProvider: TimelineProvider {
  func placeholder(in context: Context) -> PlanEntry {
    PlanEntry(date: Date(), title: "My plan", detail: "Open MFIT")
  }
  func getSnapshot(in context: Context, completion: @escaping (PlanEntry) -> Void) {
    completion(current())
  }
  func getTimeline(in context: Context, completion: @escaping (Timeline<PlanEntry>) -> Void) {
    completion(Timeline(entries: [current()], policy: .never))
  }
  func current() -> PlanEntry {
    let group = "group." + (Bundle.main.bundleIdentifier ?? "")
    guard let text = UserDefaults(suiteName: group)?.string(forKey: "plan"),
          let data = text.data(using: .utf8),
          let plan = try? JSONSerialization.jsonObject(with: data) as? [String: String],
          let title = plan["title"], let detail = plan["detail"] else {
      return PlanEntry(date: Date(), title: "My plan", detail: "Enable in MFIT → Profile → Connections")
    }
    return PlanEntry(date: Date(), title: title, detail: detail)
  }
}

struct Today: Widget {
  var body: some WidgetConfiguration {
    StaticConfiguration(kind: "MfitToday", provider: PlanProvider()) { entry in
      VStack(alignment: .leading, spacing: 7) {
        Label("MFIT", systemImage: "dumbbell.fill").font(.caption.bold()).foregroundStyle(.green)
        Text(entry.title).font(.headline).lineLimit(2).privacySensitive()
        Text(entry.detail).font(.caption).lineLimit(3).privacySensitive()
      }.frame(maxWidth: .infinity, alignment: .leading)
       .containerBackground(for: .widget) { Color(red: 0.04, green: 0.12, blue: 0.14) }
       .foregroundStyle(.white)
    }.configurationDisplayName("My plan").description("See your next MFIT workout.").supportedFamilies([.systemSmall,.systemMedium])
  }
}

struct FoodProvider: TimelineProvider {
  func placeholder(in context: Context) -> PlanEntry {
    PlanEntry(date: Date(), title: "Nutrition", detail: "Open MFIT")
  }
  func getSnapshot(in context: Context, completion: @escaping (PlanEntry) -> Void) {
    completion(current())
  }
  func getTimeline(in context: Context, completion: @escaping (Timeline<PlanEntry>) -> Void) {
    let tomorrow = Calendar.current.startOfDay(for: Calendar.current.date(byAdding: .day, value: 1, to: Date())!)
    completion(Timeline(entries: [current()], policy: .after(tomorrow)))
  }
  func current() -> PlanEntry {
    let formatter = DateFormatter()
    formatter.locale = Locale(identifier: "en_US_POSIX")
    formatter.dateFormat = "yyyy-MM-dd"
    let suite = UserDefaults(suiteName: "group." + (Bundle.main.bundleIdentifier ?? ""))
    guard let data = suite?.string(forKey: "nutrition")?.data(using: .utf8),
          let record = try? JSONSerialization.jsonObject(with: data) as? [String: String],
          record["date"] == formatter.string(from: Date()),
          let title = record["title"], let detail = record["detail"] else {
      return PlanEntry(date: Date(), title: "Nutrition", detail: "Open MFIT to refresh")
    }
    return PlanEntry(date: Date(), title: title, detail: detail)
  }
}
struct NutritionWidget: Widget {
  var body: some WidgetConfiguration {
    StaticConfiguration(kind: "MfitFood", provider: FoodProvider()) { entry in
      VStack(alignment: .leading, spacing: 8) {
        Label("MFIT", systemImage: "flame.fill").foregroundStyle(.green).font(.caption.bold())
        Text(entry.title).font(.headline).privacySensitive()
        Text(entry.detail).font(.caption).privacySensitive()
      }.frame(maxWidth: .infinity, alignment: .leading)
       .containerBackground(for: .widget) { Color(red: 0.04, green: 0.12, blue: 0.14) }
       .foregroundStyle(.white)
    }.configurationDisplayName("Nutrition").description("Today's energy and macros.").supportedFamilies([.systemSmall,.systemMedium])
  }
}
@main
struct MFITWidgets: WidgetBundle {
  var body: some Widget {
    Today()
    NutritionWidget()
    NutritionActivity()
  }
}

struct NutritionActivity: Widget {
  var body: some WidgetConfiguration {
    ActivityConfiguration(for: MFITFoodAttributes.self) { context in
      VStack(alignment: .leading, spacing: 6) {
        Label("MFIT Nutrition", systemImage: "flame.fill").foregroundStyle(.green)
        Text(context.isStale ? "Open MFIT to refresh" : context.state.title).font(.headline).privacySensitive()
        if !context.isStale { Text(context.state.detail).font(.caption).privacySensitive() }
      }.padding().activityBackgroundTint(.black).foregroundStyle(.white)
    } dynamicIsland: { context in
      DynamicIsland {
        DynamicIslandExpandedRegion(.center) {
          Text(context.state.title).privacySensitive()
        }
        DynamicIslandExpandedRegion(.bottom) {
          Text(context.state.detail).privacySensitive()
        }
      } compactLeading: { Image(systemName: "flame.fill").foregroundStyle(.green) }
      compactTrailing: { Text(context.state.title.components(separatedBy: " ").first ?? "MFIT").privacySensitive() }
      minimal: { Image(systemName: "flame.fill").foregroundStyle(.green) }
    }
  }
}
