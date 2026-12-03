/*
Package nerdctlnet implements a Gostwire decorator that discovers
nerdctl-managed CNI networks and then decorates their corresponding network
interfaces. Supported types of nerdctl/CNI networks are: “bridge”. Support for
“macvlan” is currently blocked upstream in nerdctl as well the CNI plugins.

In case of “bridge” networks this decorator labels the corresponding
Linux-kernel bridges with the nerdctl/CNI network names and IDs, using the
Gostwire-specific labels [GostwireNetworkNameKey] and
[github.com/siemens/ghostwire/v2/decorator/dockernet.GostwireNetworkIDKey].

For backwards compatibility, this decorator additionally overwrites the
deprecated alias names of these network interfaces with the network names. It
never touches the Linux kernel network interface alias names (“IfAlias”).

This decorator also copies any network labels it finds into the corresponding
network.Interface instances in a Gostwire discovery information model.
*/
package nerdctlnet
