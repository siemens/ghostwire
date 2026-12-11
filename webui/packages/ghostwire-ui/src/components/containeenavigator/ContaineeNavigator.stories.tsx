// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import type { Meta, StoryObj } from '@storybook/react-vite'

import { DEVCONTAINER_NAME_LABEL, fromjson, type JSONObject } from '../../models/gw'
import { discovery } from '../../models/gw/mock'
import mockdata from '../../models/gw/mock/mockdata.json'

import { ContaineeNavigator } from './ContaineeNavigator'

// Returns a substring filter pattern.
const substring = (pattern: string) => ({ pattern, isCaseSensitive: false, isRegexp: false })

// The mock discovery, but with a stand-alone devcontainer, as well as a
// devcontainer in a composer project together with a redis sidecar service.
const devDiscovery = (() => {
    const json = structuredClone(mockdata) as unknown as {
        'network-namespaces': { containers: { name: string, labels?: Record<string, string> }[] }[]
    }
    const containers = json['network-namespaces'].flatMap(netns => netns.containers)
    // returns the named container, making sure that it has labels.
    const container = (name: string) => {
        const cntr = containers.find(cntr => cntr.name === name)!
        cntr.labels ??= {}
        return cntr as { name: string, labels: Record<string, string> }
    }
    container('nostalgic_shannon').labels[DEVCONTAINER_NAME_LABEL] = 'ghostwire'
    container('packetflix_packetflix_1').labels[DEVCONTAINER_NAME_LABEL] = 'packetflix'
    const redis = container('ghostwire_ghostwire_1')
    redis.name = 'packetflix_redis_1'
    redis.labels['com.docker.compose.project'] = 'packetflix'
    return fromjson(json as unknown as JSONObject)
})()

const meta: Meta<typeof ContaineeNavigator> = {
    title: 'Ghostwire/ContaineeNavigator',
    component: ContaineeNavigator,
    args: {
        allnetns: discovery.networkNamespaces,
    },
    argTypes: {
        allnetns: { control: false },
        filter: { control: false },
    },
    tags: ['autodocs'],
}

export default meta

type Story = StoryObj<typeof ContaineeNavigator>

export const Standard: Story = {}

/**
 * Thanks to our mock data, this containee navigator shows quite some stuff in
 * its sections by the kinds of containees. Inside the sections, the
 * containees are in the same order as in the wiring and details views, with
 * the containees of composer projects grouped by project and Kubernetes pods
 * grouped by their namespaces.
 */
export const FilterEmpty: Story = {
    args: {
        filterEmpty: true,
    },
}

export const NoLinks: Story = {
    args: {
        nolink: true,
    },
}

/**
 * The containee filter is applied per network namespace, using the same
 * matching rules as in the wiring and details views (`netnsMatchesFilter`):
 * the pattern "edge-iot" here matches the composed "edge-iot-core" container
 * by its container name, so only the containees of its network namespace get
 * listed.
 */
export const FilterByContaineeName: Story = {
    args: {
        filter: substring('edge-iot'),
    },
}

/**
 * The containee filter also matches composer project names: the
 * "edge-iot-core" container gets listed even though its name doesn't contain
 * the pattern "mock", because it is a member of the "mock" composer project.
 */
export const FilterByProjectName: Story = {
    args: {
        filter: substring('mock'),
    },
}

/**
 * Devcontainers, including GitHub codespaces, get their own section after the
 * standalone containers, sorted by their devcontainer names in guillemets
 * preceding their dimmed container names. The devcontainer "packetflix" is
 * part of a composer project, so the project's redis sidecar service is nested
 * below it; hover over the devcontainer to see its project. The devcontainer
 * "ghostwire" instead is a stand-alone container. Filtering also matches the
 * devcontainer names.
 */
export const Devcontainers: Story = {
    args: {
        allnetns: devDiscovery.networkNamespaces,
    },
}
