import SwiftUI
import WatchConnectivity

struct WatchPlan: Decodable {
  let title: String
  let detail: String
  let exercises: [String]
  let restEnd: Double
}

final class WatchStore: NSObject, WCSessionDelegate, ObservableObject {
  @Published var plan: WatchPlan?
  override init() {
    super.init()
    if WCSession.isSupported() {
      WCSession.default.delegate = self
      WCSession.default.activate()
    }
  }
  func session(_ session: WCSession, activationDidCompleteWith state: WCSessionActivationState, error: Error?) {
    if state == .activated { receive(session.receivedApplicationContext) }
  }
  func session(_ session: WCSession, didReceiveApplicationContext context: [String: Any]) {
    receive(context)
  }
  func receive(_ context: [String: Any]) {
    let data = Data((context["plan"] as? String ?? "").utf8)
    let latest = try? JSONDecoder().decode(WatchPlan.self, from: data)
    DispatchQueue.main.async { self.plan = latest }
  }
}

@main
struct MfitWatch: App {
  @StateObject var store = WatchStore()
  @State private var timer: Date?
  var body: some Scene {
    WindowGroup {
      ScrollView {
        VStack(alignment: .leading, spacing: 8) {
          Label("MFIT", systemImage: "dumbbell.fill").foregroundStyle(.green).bold()
          if let plan = store.plan {
            Text(plan.title).font(.headline)
            Text(plan.detail).font(.caption)
            TimelineView(.periodic(from: .now, by: 1)) { ctx in
              let end = timer ?? Date(timeIntervalSince1970: plan.restEnd / 1000)
              if end > ctx.date {
                Text(end, style: .timer).font(.title2.monospacedDigit()).foregroundStyle(.green)
                Button("Skip on watch") { timer = .distantPast }
              } else {
                HStack {
                  Button("60s") { timer = Date().addingTimeInterval(60) }
                  Button("90s") { timer = Date().addingTimeInterval(90) }
                }
              }
            }.onChange(of: plan.restEnd) { _,_ in timer = nil }
            ForEach(plan.exercises.indices, id: \.self) { i in
              Divider()
              Text(plan.exercises[i]).font(.caption)
            }
          } else {
            Text("Enable Apple Watch in MFIT under Profile → Connections on your phone.")
          }
        }
      }
    }
  }
}
