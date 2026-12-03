/*
Package podmannet implements a Gostwire decorator that discovers podman (v4+)
managed networks and then decorates their corresponding Linux-kernel network
interfaces. Supported types of podman networks are “bridge”, “macvlan”, and
“ipvlan”.

In case of “bridge” networks this decorator labels the corresponding
Linux-kernel bridges with the network names and IDs, using the
Gostwire-specific labels [GostwireNetworkNameKey] and
[github.com/siemens/ghostwire/v2/decorator/dockernet.GostwireNetworkIDKey].

For “MACVLAN” and “IPVLAN” networks this decorator labels the “parent” network
interface (or “master” in Linux parlance) with the network names and IDs.

For backwards compatibility, this decorator additionally overwrites the
deprecated alias names of these network interfaces with the network names. It
never touches the Linux kernel network interface alias names (“IfAlias”).

This decorator also copies any network labels it finds into the corresponding
network.Interface instances in a Gostwire discovery information model.

# Note

The Docker-compatible podman API is subtly incompatible: it uses a different
bridge name-allocating method, and it doesn't reveal the bridge and macvlan
master names.

In consequence, we need to resort to a self-rolled minimal HTTP-over-UDS client
that supports a minimal subset of the podman-proprietary libpod API. As of
podman v4 the libpod API endpoint returns network information. As a nice
benefit, the network information endpoint abstracts from the different podmen
networking mechanisms, that is, CNI-based and/or [netavark]-based.

[netavark]: https://github.com/containers/netavark
*/
package podmannet
