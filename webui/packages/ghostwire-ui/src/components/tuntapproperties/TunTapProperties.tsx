// (c) Siemens AG 2023, 2026
//
// SPDX-License-Identifier: MIT


import { ProcessInfo } from "../processinfo"
import { type NetworkInterface } from "../../models/gw"

export interface TunTapPropertiesProps {
    /** (VXLAN) network interface object. */
    nif: NetworkInterface
    /** CSS class name(s) */
    className?: string
}

/**
 * Renders additional properties of a TAP or TUN network interface, such as the
 * processes handling the traffic.
 */
export const TunTapProperties = ({ nif, className }: TunTapPropertiesProps) => {
    const tuntap = nif.tuntapDetails

    if (!tuntap || !tuntap.processors.length) {
        return null
    }
    return (<div className={className || ''}>
        {tuntap.processors
            .toSorted((proc1, proc2) => proc1.pid - proc2.pid)
            .map((proc) =>
                <div key={`${nif.name}-${proc.pid}`} >
                    <ProcessInfo
                        cmdline={proc.cmdline}
                        containee={proc.containee}
                        pid={proc.pid} />
                </div>)
        }
    </div>)
}
