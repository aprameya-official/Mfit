Pod::Spec.new do |s|
  s.name = 'MfitCompanion'
  s.version = '1.0.0'
  s.summary = 'MFIT workout and device bridge'
  s.description = s.summary
  s.author = 'MFIT'
  s.license = 'Private'
  s.homepage = 'https://github.com/aprameya-official/Mfit'
  s.source = { :git => s.homepage + '.git' }
  s.platforms = { :ios => '15.1' }
  s.swift_version = '5.9'
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.frameworks = 'HealthKit', 'WidgetKit', 'WatchConnectivity'
  s.source_files = '*.swift'
end
