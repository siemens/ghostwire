/*
Package dockernet implements a Gostwire decorator that discovers Docker-managed
networks and then decorates their corresponding Linux-kernel network interfaces.
Supported types of Docker networks are “bridge” and “macvlan”.

In case of “bridge” networks this decorator labels the corresponding
Linux-kernel bridges with the Docker network names and IDs, using the
Gostwire-specific labels [GostwireNetworkNameKey] and [GostwireNetworkIDKey].

For “MACVLAN” networks this decorator labels the “parent” network interface (or
“master” in Linux parlance) with the Docker network names and IDs.

For backwards compatibility, this decorator additionally overwrites the
deprecated alias names of these network interfaces with the Docker network
names. It never touches the Linux kernel network interface alias names
(“IfAlias”).

This decorator also copies any network labels it finds into the corresponding
network.Interface instances in a Gostwire discovery information model.
*/
package dockernet
