require 'yaml'
require 'json'
bank = %w[a1 a2 b1 b2 c1].to_h do |level|
  [level, YAML.safe_load(File.read(File.join(__dir__, "../_data/#{level}.yml")))]
end
puts File.read(File.join(__dir__, 'receiver.gs'))
puts "const BANK = #{JSON.generate(bank)};"
