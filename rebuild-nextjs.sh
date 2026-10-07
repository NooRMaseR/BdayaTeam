echo "closing podman-compose"
podman-compose down
echo "podman-compose down completed"
echo "removing volume"
podman volume rm -f bdayateam_nextjs_static
echo "volume removed"
echo "rebuilding nextjs container"
podman-compose build nextjs
echo "nextjs has been rebuilt"
