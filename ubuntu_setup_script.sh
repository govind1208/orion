#!/bin/bash

# Ubuntu Web Development Setup Script
# For Angular, NestJS, PostgreSQL stack

echo "Starting Ubuntu setup for web development..."

# System Updates
sudo apt update && sudo apt upgrade -y

# Essential Development Tools

sudo apt install -y build-essential git curl wget vim nano tree htop unzip p7zip-full software-properties-common apt-transport-https

# Web Browsers & System Utilities
# Pre-accept EULA for Microsoft fonts (as I was not able to accept or deny and the whole process was stuck)
echo ttf-mscorefonts-installer msttcorefonts/accepted-mscorefonts-eula select true | sudo debconf-set-selections
sudo apt install -y ubuntu-restricted-extras

# Brave Browser
sudo curl -fsSLo /usr/share/keyrings/brave-browser-archive-keyring.gpg https://brave-browser-apt-release.s3.brave.com/brave-browser-archive-keyring.gpg
echo "deb [signed-by=/usr/share/keyrings/brave-browser-archive-keyring.gpg] https://brave-browser-apt-release.s3.brave.com/ stable main" | sudo tee /etc/apt/sources.list.d/brave-browser-release.list
sudo apt update
sudo apt install -y brave-browser

# Database & Caching
sudo apt install -y postgresql postgresql-contrib
sudo snap install pgadmin4    # as pgadmin4 is not available in snap

# Valkey (Redis alternative)
curl -fsSL https://download.valkey.io/keyring.gpg | sudo gpg --dearmor -o /usr/share/keyrings/valkey-archive-keyring.gpg
echo "deb [signed-by=/usr/share/keyrings/valkey-archive-keyring.gpg] https://download.valkey.io/deb stable main" | sudo tee /etc/apt/sources.list.d/valkey.list
sudo apt update
sudo apt install -y valkey
# or 
# do
# sudo snap install valkey

# It seems that apt package is broken, so we may have to execute the command:
#sudo rm /etc/apt/sources.list.d/valkey.list
#sudo apt update

# Web Server & Tools
sudo apt install -y nginx jq

# Node.js 22 LTS (via NodeSource)
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs

# Global npm packages
sudo npm install -g @angular/cli@20.0.1 @nestjs/cli@10.4.2 pnpm pm2

# Optional: VS Code
wget -qO- https://packages.microsoft.com/keys/microsoft.asc | gpg --dearmor > packages.microsoft.gpg
sudo install -o root -g root -m 644 packages.microsoft.gpg /etc/apt/trusted.gpg.d/
sudo sh -c 'echo "deb [arch=amd64,arm64,armhf signed-by=/etc/apt/trusted.gpg.d/packages.microsoft.gpg] https://packages.microsoft.com/repos/code stable main" > /etc/apt/sources.list.d/vscode.list'
sudo apt update
sudo apt install -y code

# Start services
sudo systemctl enable postgresql
sudo systemctl start postgresql
sudo systemctl enable valkey
sudo systemctl start valkey

echo "If there was an issue in some part of the setup, run the command: sudo dpkg --configure -a, and try to install it again"
echo "Setup complete! Please logout and login again for Docker permissions to take effect."
echo "Note: Install Apidog manually from their website."
