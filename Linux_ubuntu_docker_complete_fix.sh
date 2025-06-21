#!/bin/bash

# Complete Docker removal and clean reinstall script

echo "=== COMPLETE DOCKER CLEANUP ==="

# Stop all Docker services
sudo systemctl stop docker docker.socket containerd

# Remove all Docker packages
sudo apt purge -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin docker.io docker-compose

# Remove Docker directories and files
sudo rm -rf /var/lib/docker
sudo rm -rf /var/lib/containerd
sudo rm -rf /etc/docker
sudo rm -rf ~/.docker

# Remove repository files
sudo rm -f /etc/apt/sources.list.d/docker.list
sudo rm -f /usr/share/keyrings/docker-archive-keyring.gpg
sudo rm -f /etc/apt/keyrings/docker.gpg

# Clean up groups - remove user from all docker-related groups
sudo gpasswd -d $USER docker 2>/dev/null
sudo groupdel docker 2>/dev/null

# Remove systemd files
sudo rm -f /lib/systemd/system/docker.service
sudo rm -f /lib/systemd/system/docker.socket
sudo rm -f /etc/systemd/system/docker.service.d/override.conf

# Reload systemd
sudo systemctl daemon-reload
sudo systemctl reset-failed

# Clean apt cache
sudo apt autoremove -y
sudo apt autoclean

echo "=== FRESH DOCKER INSTALLATION ==="

# Update system
sudo apt update
sudo apt install -y ca-certificates curl gnupg lsb-release

# Add Docker GPG key
sudo mkdir -p /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg

# Add Docker repository
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu $(lsb_release -cs) stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null

# Install Docker
sudo apt update
sudo apt install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin

# Start Docker service
sudo systemctl start docker
sudo systemctl enable docker

# Create docker group with specific GID and add user
sudo groupadd -f docker
sudo usermod -aG docker $USER

# Fix socket permissions
sudo chown root:docker /var/run/docker.sock
sudo chmod 660 /var/run/docker.sock

# Verify installation
echo "=== VERIFICATION ==="
sudo systemctl status docker --no-pager
docker --version
sudo docker run hello-world

echo "=== POST-INSTALL INSTRUCTIONS ==="
echo "1. Log out completely (not just lock screen)"
echo "2. Log back in"
echo "3. Run: docker run hello-world"
echo "4. If still issues, run: newgrp docker"