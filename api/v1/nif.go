// (c) Siemens AG 2023
//
// SPDX-License-Identifier: MIT

package v1

import (
	"net"
	"strings"

	"github.com/thediveo/lxkns/model"

	"github.com/siemens/ghostwire/v2/network"
)

// networkInterface is the API v1 JSON representation of an individual network
// interface.
type networkInterface struct {
	ID            string                `json:"id"`
	Kind          string                `json:"kind"`
	Name          string                `json:"name"`
	Alias         string                `json:"alias,omitempty"` // Deprecated: use IfAlias and the "gostwire/network/name" label instead.
	IfAlias       string                `json:"ifalias,omitempty"`
	AltNames      []string              `json:"altnames,omitempty"`
	Index         int                   `json:"index"`
	Addresses     addresses             `json:"addresses"`
	Operstate     string                `json:"operstate"`
	Physical      bool                  `json:"physical"`
	Loopback      bool                  `json:"loopback,omitempty"`
	DriverInfo    network.NifDriverInfo `json:"driverinfo"`
	Promiscuous   bool                  `json:"promisc"`
	Labels        model.Labels          `json:"labels,omitempty"`
	Master        *nifRef               `json:"master,omitempty"`
	MacvlanMaster *nifRef               `json:"macvlan,omitempty"` // admittedly stupid naming.
	Macvlans      []*nifRef             `json:"macvlans,omitempty"`
	IpvlanMaster  *nifRef               `json:"ipvlan,omitempty"`
	Ipvlans       []*nifRef             `json:"ipvlans,omitempty"`
	Slaves        []*nifRef             `json:"slaves,omitempty"`
	Peer          *peerNifRef           `json:"peer,omitempty"`
	Netkit        *netkitConfig         `json:"netkit,omitempty"`
	TunTap        *tuntapConfig         `json:"tuntap,omitempty"`
	Vxlan         *vxlanConfig          `json:"vxlan,omitempty"`
	Vlan          *vlanConfig           `json:"vlan,omitempty"`
	SRIOVRole     network.SRIOVRole     `json:"sr-iov-role,omitempty"`
	PF            *nifRef               `json:"pf,omitempty"`
}

type addresses struct {
	MAC  string            `json:"mac"`
	IPv4 []network.Address `json:"ipv4"`
	IPv6 []network.Address `json:"ipv6"`
}

// vxlanConfig is optional and carries VXLAN-specific network interface
// information.
type vxlanConfig struct {
	UnderlayID      string          `json:"idref"`
	VID             uint32          `json:"vid"`
	ArpProxy        bool            `json:"arp-proxy"`
	Source          *sourceIP       `json:"source,omitempty"`
	SourcePortRange sourcePortRange `json:"source-portrange"`
	Remote          *remoteIP       `json:"remote,omitempty"`
	RemotePort      uint16          `json:"remote-port"`
}

type processor owner

// tuntapConfig is optional and carries TUN/TAP-specific network interface
// information, especially whether it is a TAP or a TUN.
type tuntapConfig struct {
	Mode       string      `json:"mode"`
	Processors []processor `json:"processors"`
}

type sourceIP struct {
	IPv4 net.IP `json:"source_ipv4,omitempty"`
	IPv6 net.IP `json:"source_ipv6,omitempty"`
}

type sourcePortRange struct {
	Low  uint16 `json:"low"`
	High uint16 `json:"high"`
}

type remoteIP struct {
	IPv4 net.IP `json:"remote_ipv4,omitempty"`
	IPv6 net.IP `json:"remote_ipv6,omitempty"`
}

type vlanConfig struct {
	VID          uint16 `json:"vid"`
	VlanProtocol int    `json:"vlan-protocol"`
}

// netkitConfig is optional and carries netkit-specific network interface
// information.
type netkitConfig struct {
	Mode       string `json:"mode"`
	Policy     string `json:"policy"`
	PeerPolicy string `json:"peer-policy,omitempty"`
	Primary    bool   `json:"primary"`
	Single     bool   `json:"single"`
}

// newNif returns a properly set up JSON networkInterface, given a discovered
// network.NetworkInterface.
func newNif(nif network.Interface) networkInterface {
	// Handle network interface having a bridge master.
	var master *nifRef
	if nif.Nif().Bridge != nil {
		master = newNifRef(nif.Nif().Bridge)
	}
	// Handle a VETH or netkit peer, if present.
	var peer *peerNifRef
	if p := network.PeerOf(nif); p != nil {
		peer = &peerNifRef{
			ID:    nifID(p),
			Index: p.Nif().Index,
			Name:  p.Nif().Name,
		}
	}
	var netkitcfg *netkitConfig
	if netkit, ok := nif.(network.Netkit); ok {
		nk := netkit.Netkit()
		netkitcfg = &netkitConfig{
			Mode:    nk.Mode.String(),
			Policy:  nk.Policy.String(),
			Primary: nk.Primary,
			Single:  nk.Single,
		}
		if !nk.Single {
			netkitcfg.PeerPolicy = nk.PeerPolicy.String()
		}
	}
	// Handle a MACVLAN master.
	var macvlanmaster *nifRef
	if macvlan, ok := nif.(network.Macvlan); ok {
		macvlanmaster = newNifRef(macvlan.Macvlan().Master)
	}
	var ipvlanmaster *nifRef
	if ipvlan, ok := nif.(network.Ipvlan); ok {
		ipvlanmaster = newNifRef(ipvlan.Ipvlan().Master)
	}
	// Handle slaves of bridges, but also of other masters, and even of PFs.
	var slaves []*nifRef
	if bridge, ok := nif.(network.Bridge); ok {
		for _, port := range bridge.Bridge().Ports {
			slaves = append(slaves, newNifRef(port))
		}
	}
	var macvlans, ipvlans []*nifRef
	for _, nif := range nif.Nif().Slaves {
		switch nif.Nif().Kind {
		case "macvlan":
			macvlans = append(macvlans, newNifRef(nif))
		case "ipvlan":
			ipvlans = append(ipvlans, newNifRef(nif))
		default:
			slaves = append(slaves, newNifRef(nif))
		}
	}
	// Handle a VF.
	var pf *nifRef
	if pfnif := nif.Nif().PF; pfnif != nil {
		pf = newNifRef(pfnif)
	}
	// Handle a VXLAN.
	var vxlancfg *vxlanConfig
	if vxlan, ok := nif.(network.Vxlan); ok {
		vx := vxlan.Vxlan()
		var srcportrange sourcePortRange
		if vx.SourcePortLow != 0 {
			srcportrange = sourcePortRange{
				Low:  vx.SourcePortLow,
				High: vx.SourcePortHigh,
			}
		}
		var src *sourceIP
		if len(vx.Sourcev4) != 0 || len(vx.Sourcev6) != 0 {
			src = &sourceIP{
				IPv4: vx.Sourcev4,
				IPv6: vx.Sourcev6,
			}
		}
		var rem *remoteIP
		if len(vx.Groupv4) != 0 || len(vx.Groupv6) != 0 {
			rem = &remoteIP{
				IPv4: vx.Groupv4,
				IPv6: vx.Groupv6,
			}
		}
		vxlancfg = &vxlanConfig{
			UnderlayID:      nifID(vx.Master),
			VID:             vx.VID,
			ArpProxy:        vx.ArpProxy,
			Source:          src,
			SourcePortRange: srcportrange,
			Remote:          rem,
			RemotePort:      vx.DestinationPort,
		}
	}
	// Handle a TUN/TAP.
	var tuntapcfg *tuntapConfig
	if tuntap, ok := nif.(network.TunTap); ok {
		tt := tuntap.TunTap()
		tuntapcfg = &tuntapConfig{}
		switch tt.Mode {
		case network.TunTapModeTap:
			tuntapcfg.Mode = "tap"
		case network.TunTapModeTun:
			tuntapcfg.Mode = "tun"
		}
		processors := make([]processor, 0, len(tt.Processors))
		for _, proc := range tt.Processors {
			processors = append(processors, processor{
				PID:          proc.PID,
				Cmdline:      strings.Join(proc.Cmdline, " "),
				ContainerRef: cntrID(leader(proc)),
			})
		}
		tuntapcfg.Processors = processors
	}
	// Handle a VLAN.
	var vlancfg *vlanConfig
	if vlan, ok := nif.(network.Vlan); ok {
		vl := vlan.Vlan()
		vlancfg = &vlanConfig{
			VID:          vl.VID,
			VlanProtocol: int(vl.VlanProtocol),
		}
		master = newNifRef(vl.Master)
	}

	nifattrs := nif.Nif()
	return networkInterface{
		ID:       nifID(nif),
		Name:     nifattrs.Name,
		Alias:    nifattrs.Alias,
		IfAlias:  nifattrs.IfAlias,
		AltNames: nifattrs.AltNames,
		Index:    nifattrs.Index,
		Kind:     nifattrs.Kind,
		Addresses: addresses{
			MAC:  nifattrs.L2Addr.String(),
			IPv4: nifattrs.Addrsv4,
			IPv6: nifattrs.Addrsv6,
		},
		Physical:      nifattrs.Physical,
		Loopback:      nifattrs.Loopback,
		DriverInfo:    nifattrs.DriverInfo,
		Promiscuous:   nifattrs.Promiscuous,
		Operstate:     nifattrs.State.Name(),
		Labels:        nifattrs.Labels,
		Master:        master,
		MacvlanMaster: macvlanmaster,
		Macvlans:      macvlans,
		IpvlanMaster:  ipvlanmaster,
		Ipvlans:       ipvlans,
		Peer:          peer,
		Netkit:        netkitcfg,
		Slaves:        slaves,
		Vxlan:         vxlancfg,
		TunTap:        tuntapcfg,
		Vlan:          vlancfg,
		SRIOVRole:     nifattrs.SRIOVRole,
		PF:            pf,
	}
}

// nifRef represents an intra-JSON document network interface reference.
type nifRef struct {
	ID    string `json:"idref"`
	Index int    `json:"index"`
	Name  string `json:"name"`
}

// peerNifRef represents an intra-JSON document VETH network interface
// reference. And yes, that has been a bad idea right from the beginning, why
// did I do this?
type peerNifRef struct {
	ID    string `json:"peer-idref"`
	Index int    `json:"peer-index"`
	Name  string `json:"peer-name"`
}

// newNifRef returns a new intra-JSON document network interface reference.
func newNifRef(nif network.Interface) *nifRef {
	if nif == nil {
		return nil
	}
	return &nifRef{
		ID:    nifID(nif),
		Index: nif.Nif().Index,
		Name:  nif.Nif().Name,
	}
}
