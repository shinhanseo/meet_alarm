require 'xcodeproj'
require 'fileutils'
require 'json'
root = File.expand_path('../../ios', __dir__)
project = Xcodeproj::Project.open(Dir[File.join(root, '*.xcodeproj')].first)
app = project.targets.find { |t| t.product_type == 'com.apple.product-type.application' }
dir = File.join(root, 'GomLive')
FileUtils.mkdir_p(dir)
Dir[File.join(__dir__, '*.{swift,m,plist}')].each { |path| FileUtils.cp(path, dir) }
catalog = File.join(dir, 'Bears.xcassets')
FileUtils.mkdir_p(catalog)
info = {author: 'xcode', version: 1}
File.write(File.join(catalog, 'Contents.json'), JSON.generate(info: info))
%w[hurry camera].each do |bear|
  [20, 60].each do |points|
    set = File.join(catalog, "#{bear}#{points}.imageset")
    FileUtils.mkdir_p(set)
    images = (1..3).map do |scale|
      filename = "#{bear}@#{scale}x.png"
      source = File.join(__dir__, "../../assets/bears/bear_#{bear}.png")
      system('sips', '-Z', (scale * points).to_s, source, '--out', File.join(set, filename)) or raise 'Cannot prepare widget images'
      {filename: filename, idiom: 'universal', scale: "#{scale}x"}
    end
    File.write(File.join(set, 'Contents.json'), JSON.generate(info: info, images: images))
  end
end
group = project.main_group.find_subpath('GomLive', true)
group.path = 'GomLive'
widget = project.targets.find { |t| t.name == 'GomLive' }
unless widget
  widget = project.new_target(:app_extension, 'GomLive', :ios, '16.2')
  app.add_dependency(widget)
  embed = app.new_copy_files_build_phase('Embed Gom Live Activity')
  embed.dst_subfolder_spec = '13'
  embed.add_file_reference(widget.product_reference, true)
  phases = app.build_phases
  phases.move_from(phases.index(embed), phases.index(app.resources_build_phase) + 1)
end
plist = Xcodeproj::Plist.read_from_path(File.join(root, app.name, 'Info.plist'))
widget.build_configurations.each do |config|
  host = app.build_configurations.find { |c| c.name == config.name }.build_settings
  config.build_settings.merge!({
    'PRODUCT_BUNDLE_IDENTIFIER' => host['PRODUCT_BUNDLE_IDENTIFIER'] + '.GomLive',
    'INFOPLIST_FILE' => 'GomLive/Info.plist', 'SWIFT_VERSION' => '5.0',
    'PRODUCT_NAME' => 'GomLive', 'SKIP_INSTALL' => 'YES', 'APPLICATION_EXTENSION_API_ONLY' => 'YES',
    'TARGETED_DEVICE_FAMILY' => '1', 'CURRENT_PROJECT_VERSION' => plist['CFBundleVersion'],
    'MARKETING_VERSION' => plist['CFBundleShortVersionString'],
    'LD_RUNPATH_SEARCH_PATHS' => '$(inherited) @executable_path/Frameworks @executable_path/../../Frameworks'
  })
  config.build_settings['DEVELOPMENT_TEAM'] = host['DEVELOPMENT_TEAM'] if host['DEVELOPMENT_TEAM']
end
%w[GomAttributes.swift GomBridge.swift GomBridge.m GomWidget.swift Bears.xcassets].each do |file|
  ref = group.files.find { |f| f.path == file } || group.new_file(file)
  if file.end_with?('.xcassets')
    widget.resources_build_phase.add_file_reference(ref, true)
  else
    app.source_build_phase.add_file_reference(ref, true) unless file == 'GomWidget.swift'
    widget.source_build_phase.add_file_reference(ref, true) unless file.start_with?('GomBridge')
  end
end
project.save
