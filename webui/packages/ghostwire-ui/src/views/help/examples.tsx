// (c) Siemens AG 2023, 2026
//
// SPDX-License-Identifier: MIT

import { useAtom } from 'jotai'
import JSBI from 'jsbi'

import { Box, SvgIcon, type SvgIconProps } from '@mui/material'

import { ContaineeNavigator } from '../../components/containeenavigator'
import { FilterInput, type FilterPattern } from '../../components/filterinput'
import ContainerIcon from '../../icons/containees/Container'
import { ContainerState, GHOSTWIRE_LABEL_ROOT, type NetworkNamespaces } from '../../models/gw'
import { filterCaseSensitiveAtom, filterPatternAtom, filterRegexpAtom } from '../settings'
import { containerBox, containerBoxProcess, initNetns, morbidNetns, pod, podBox, processNetns } from './mockdata'

// Example network namespaces with a selection of containees.
const exampleNetns: NetworkNamespaces = [
    initNetns,
    morbidNetns,
    {
        ...morbidNetns, containers: [{
            ...containerBox,
            ealdorman: { ...containerBoxProcess, capbnd: JSBI.leftShift(JSBI.BigInt(1), JSBI.BigInt(21)) },
            state: ContainerState.Paused,
            name: 'Patient_Penguin_1',
        }],
    },
    { ...morbidNetns, pods: [pod], containers: [podBox] },
    {
        ...morbidNetns, containers: [{
            ...containerBox,
            name: 'Privileged_Pinhead_1',
            labels: { [GHOSTWIRE_LABEL_ROOT + 'container/privileged']: 'True' },
        }],
    },
    processNetns,
]

/**
 * Renders a live example of the containee navigator with its filter, for use
 * in the help.
 */
export const NavigatorExample = () => {
    const [pattern, setPattern] = useAtom(filterPatternAtom)
    const [isCaseSensitive, setCaseSensitive] = useAtom(filterCaseSensitiveAtom)
    const [isRegexp, setRegexp] = useAtom(filterRegexpAtom)
    const filter: FilterPattern = { pattern, isCaseSensitive, isRegexp }

    const handleFilterChange = (fp: FilterPattern) => {
        setPattern(fp.pattern)
        setCaseSensitive(fp.isCaseSensitive)
        setRegexp(fp.isRegexp)
    }

    return <Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, px: 2, pt: 1.5, typography: 'subtitle2' }}>
            <ContainerIcon fontSize="small" /> Containees
        </Box>
        <Box sx={{ px: 2, pb: 1 }}>
            <FilterInput filterPattern={filter} onChange={handleFilterChange} />
        </Box>
        <ContaineeNavigator nolink allnetns={exampleNetns} filter={filter} />
    </Box>
}

/**
 * Renders the "burger" icon of the button for opening the Siemens iX
 * application menu on small screens, which isn't part of the iX icons.
 */
export const MenuBurgerIcon = (props: SvgIconProps) =>
    <SvgIcon viewBox="0 0 20 20" {...props}>
        <rect x="2" y="4" width="16" height="2" />
        <rect x="2" y="9" width="10" height="2" />
        <rect x="2" y="14" width="16" height="2" />
    </SvgIcon>
