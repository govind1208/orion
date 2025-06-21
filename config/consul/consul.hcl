# config/consul/consul.hcl - Consul configuration
datacenter = "titan-dc1"
data_dir = "/consul/data"
log_level = "INFO"
node_name = "titan-consul"
server = true

ui_config {
  enabled = true
}

connect {
  enabled = true
}

# Key-Value store for configuration
kv_config {
  max_value_size = 1048576  # 1MB
}

# Service discovery
service {
  name = "consul"
  tags = ["config", "discovery"]
  port = 8500
  check {
    http = "http://localhost:8500/v1/status/leader"
    interval = "10s"
  }
}

