// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

package v1

import (
	"encoding/json"
	"net"

	"github.com/getkin/kin-openapi/openapi3"
	"golang.org/x/sys/unix"

	"github.com/siemens/ghostwire/v2/network"

	. "github.com/onsi/ginkgo/v2"
	. "github.com/onsi/gomega"
	. "github.com/thediveo/success"
)

var _ = Describe("v1 transport ports", func() {

	It("marks the IPv4 ports of dual-stack IPv6 sockets", func() {
		listening := func(ip net.IP, port uint16, v4mapped bool) network.ProcessSocket {
			return network.ProcessSocket{
				Family:          unix.AF_INET,
				Protocol:        unix.IPPROTO_TCP,
				LocalIP:         ip,
				LocalPort:       port,
				RemoteIP:        net.IP{0, 0, 0, 0},
				State:           network.TCP_LISTEN,
				SimplifiedState: network.Listening,
				IPv4Mapped:      v4mapped,
			}
		}
		jtext := Successful(json.Marshal(ports{
			listening(net.IP{127, 0, 0, 11}, 44155, false),
			listening(net.IP{0, 0, 0, 0}, 5000, true),
		}))

		var jports []map[string]any
		Expect(json.Unmarshal(jtext, &jports)).To(Succeed())
		Expect(jports).To(HaveExactElements(
			HaveKeyWithValue("v4mapped", false),
			HaveKeyWithValue("v4mapped", true)))

		spec := Successful(openapi3.NewLoader().LoadFromFile("../openapi-spec/ghostwire-v1.yaml"))
		var jportsraw []json.RawMessage
		Expect(json.Unmarshal(jtext, &jportsraw)).To(Succeed())
		Expect(jportsraw).To(HaveEach(WithTransform(
			func(jport json.RawMessage) error { return validate(spec, "IP-Port", jport) },
			Succeed())))
	})

})
