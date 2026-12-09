// (c) Siemens AG 2023, 2026
//
// SPDX-License-Identifier: MIT

import { useAtom } from 'jotai'
import JSBI from 'jsbi'

import styled from '@emotion/styled'
import { SvgIcon, type SvgIconProps } from '../../components/svgicon'

import { typography } from '../../utils/typography'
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

const NavigatorHeading = styled('div')(({ theme }) => ({
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(1),
    padding: theme.spacing(1.5, 2, 0),
    ...typography(theme.typography.subtitle2),
}))

const NavigatorFilter = styled('div')(({ theme }) => ({
    padding: theme.spacing(0, 2, 1),
}))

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

    return <div>
        <NavigatorHeading>
            <ContainerIcon fontSize="small" /> Containees
        </NavigatorHeading>
        <NavigatorFilter>
            <FilterInput filterPattern={filter} onChange={handleFilterChange} />
        </NavigatorFilter>
        <ContaineeNavigator nolink allnetns={exampleNetns} filter={filter} />
    </div>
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
