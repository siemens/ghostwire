// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

package edgecore

import (
	"context"
	"io/fs"
	"os"
	"path/filepath"
	"strings"
	"time"

	"github.com/siemens/ieddata"
	"github.com/thediveo/lxkns/model"
	"github.com/thediveo/morbyd/v2"
	"github.com/thediveo/morbyd/v2/run"
	"github.com/thediveo/morbyd/v2/session"
	"github.com/thediveo/whalewatcher/v2/engineclient/moby"

	"github.com/onsi/gomega/types"

	. "github.com/onsi/ginkgo/v2"
	. "github.com/onsi/gomega"
	. "github.com/thediveo/success"
)

var _ = Describe("Industrial Edge core runtime container", func() {

	core := &model.Container{Name: ieddata.EdgeIotCoreContainerName, PID: 42}

	DescribeTable("locating the core container",
		func(engines []*model.ContainerEngine, expected types.GomegaMatcher) {
			Expect(Container(engines)).To(expected)
		},
		Entry("no engines", nil, BeNil()),
		Entry("Docker-managed core container",
			[]*model.ContainerEngine{
				{Type: "containerd.io", Containers: []*model.Container{{Name: "foo"}}},
				{Type: moby.Type, Containers: []*model.Container{{Name: "bar"}, core}},
			},
			BeIdenticalTo(core)),
		Entry("core container not managed by Docker",
			[]*model.ContainerEngine{{Type: "containerd.io", Containers: []*model.Container{core}}},
			BeNil()),
		Entry("core container without PID",
			[]*model.ContainerEngine{
				{Type: moby.Type, Containers: []*model.Container{{Name: ieddata.EdgeIotCoreContainerName}}},
			},
			BeNil()),
		Entry("first core container without PID",
			[]*model.ContainerEngine{
				{Type: moby.Type, Containers: []*model.Container{{Name: ieddata.EdgeIotCoreContainerName}}},
				{Type: moby.Type, Containers: []*model.Container{core}},
			},
			BeNil()),
		Entry("no core container",
			[]*model.ContainerEngine{{Type: moby.Type, Containers: []*model.Container{{Name: "foo"}}}},
			BeNil()),
	)

	Context("root file system", func() {

		self := model.PIDType(os.Getpid())

		It("rejects invalid paths", func() {
			fsys := RootFS(self)
			Expect(fsys.Open("/etc/hostname")).Error().To(MatchError(fs.ErrInvalid))
			Expect(fsys.Open("../etc/hostname")).Error().To(MatchError(fs.ErrInvalid))
		})

		It("reads files and directories, resolving symbolic links", func() {
			tmpdir := Successful(os.MkdirTemp("", "ghostwire-edgecore-test-"))
			DeferCleanup(os.RemoveAll, tmpdir)
			Expect(os.WriteFile(filepath.Join(tmpdir, "foo.conf"), []byte("foo"), 0o600)).To(Succeed())
			Expect(os.Symlink(filepath.Join(tmpdir, "foo.conf"), filepath.Join(tmpdir, "link"))).To(Succeed())

			fsys := RootFS(self)
			dir := strings.TrimPrefix(tmpdir, "/")
			Expect(fs.ReadFile(fsys, dir+"/link")).To(Equal([]byte("foo")))
			Expect(fs.ReadDir(fsys, dir)).To(ConsistOf(
				HaveField("Name()", "foo.conf"),
				HaveField("Name()", "link"),
			))
			Expect(fs.ReadFile(fsys, dir+"/bar.conf")).Error().To(MatchError(fs.ErrNotExist))
		})

		It("resolves absolute symbolic links inside the root of a container", func(ctx context.Context) {
			if os.Getuid() != 0 {
				Skip("needs root")
			}
			sess := Successful(morbyd.NewSession(ctx, session.WithAutoCleaning("test.ghostwire.edgecore=")))
			DeferCleanup(sess.Close)
			cntr := Successful(sess.Run(ctx, "busybox:latest",
				run.WithCommand("/bin/sh", "-c",
					"echo inside > /hello && ln -s /hello /link && mkdir /conf.d && touch /conf.d/foo.conf"+
						" && while true; do sleep 1; done"),
				run.WithCombinedOutput(GinkgoWriter)))
			fsys := RootFS(model.PIDType(Successful(cntr.PID(ctx))))

			Eventually(fs.ReadFile).WithArguments(fsys, "link").
				Within(5 * time.Second).ProbeEvery(100 * time.Millisecond).
				Should(Equal([]byte("inside\n")))
			Expect(fs.ReadDir(fsys, "conf.d")).To(ConsistOf(HaveField("Name()", "foo.conf")))
		})

	})

})
