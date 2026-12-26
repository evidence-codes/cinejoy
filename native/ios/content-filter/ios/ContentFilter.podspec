Pod::Spec.new do |s|
  s.name           = 'ContentFilter'
  s.version        = '1.0.0'
  s.summary        = 'WebKit content rules for the in-app browser'
  s.license        = 'Private'
  s.author         = 'CineJoy'
  s.homepage       = 'https://localhost'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { :path => '.' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.source_files   = '**/*.swift'
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES' }
end
