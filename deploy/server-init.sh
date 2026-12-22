#!/usr/bin/env bash
# 腾讯云 Ubuntu 服务器初始化脚本：安装 nginx / rsync，创建站点目录并启用配置
# 在服务器上执行：sudo bash deploy/server-init.sh
set -euo pipefail

DEPLOY_USER="${SUDO_USER:-$USER}"
WEB_ROOT="/var/www/hongxiang"
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"

apt-get update
apt-get install -y nginx rsync

mkdir -p "$WEB_ROOT"
chown -R "$DEPLOY_USER":"$DEPLOY_USER" "$WEB_ROOT"

cp "$SCRIPT_DIR/nginx.conf" /etc/nginx/conf.d/hongxiang.conf
rm -f /etc/nginx/sites-enabled/default

nginx -t
systemctl enable nginx
systemctl restart nginx

echo "初始化完成：部署目录 $WEB_ROOT（属主 $DEPLOY_USER），站点已监听 80 端口"
