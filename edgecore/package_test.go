// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

package edgecore

import (
	"testing"

	. "github.com/onsi/ginkgo/v2"
	. "github.com/onsi/gomega"
)

func TestEdgecore(t *testing.T) {
	RegisterFailHandler(Fail)
	RunSpecs(t, "ghostwire/edgecore package")
}
