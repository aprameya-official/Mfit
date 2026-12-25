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

@main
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
