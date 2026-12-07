// (c) Siemens AG 2023, 2026
//
// SPDX-License-Identifier: MIT


import { useAtom } from 'jotai'

import { IxIconButton, IxTooltip } from '@siemens/ix-react'
import { iconReload } from '@siemens/ix-icons/icons'

import { discoveryRefreshingAtom } from '../discovery'
import useId from '../../hooks/id/id'

/**
 * Renders a small refresh icon button that triggers an ad-hoc discovery
 * refresh when clicked; clicks while a refresh is already ongoing are ignored.
 */
const RefreshButton = () => {

    const id = useId('refreshbutton-')
    const [, setRefreshing] = useAtom(discoveryRefreshingAtom)

    return <>
        <IxIconButton
            id={id}
            variant="subtle-tertiary"
            size="16"
            icon={iconReload}
            aria-label="refresh"
            onClick={() => setRefreshing(true)}
        />
        <IxTooltip for={`#${id}`}>refresh</IxTooltip>
    </>

}

export default RefreshButton
