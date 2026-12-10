// (c) Siemens AG 2023, 2026
//
// SPDX-License-Identifier: MIT

import type { ReactNode, Ref } from 'react'

import { IxTypography } from '@siemens/ix-react'

import { FilterIcon } from '../../icons/ix/Filter'
import { InfoIcon } from '../../icons/ix/Info'
import { Ghost } from '../../components/ghost'
import { Metadata } from '../../components/metadata'
import { RefreshButton } from '../../components/refreshbutton'
import { StripedNotice } from '../../components/stripednotice'

import type { FilteredNetnses } from './filterednetnses'
import { ViewScroller } from './ViewScroller'

export interface NothingDiscoveredProps {
    /** reference to the element to take snapshots of. */
    ref?: Ref<HTMLDivElement>
}

/**
 * Renders a ghostly notice that nothing has been discovered yet, together with
 * a button to refresh the discovery.
 */
export const NothingDiscovered = ({ ref }: NothingDiscoveredProps) =>
    <Ghost m={1}>
        <div ref={ref}>
            <IxTypography format="body-paragraph" textColor="secondary">
                <InfoIcon color="inherit" style={{ verticalAlign: 'middle' }} />&nbsp;
                nothing discovered yet, please refresh <RefreshButton />
            </IxTypography>
        </div>
    </Ghost>

export interface NetnsOverviewProps {
    /** reference to the element to take snapshots of. */
    ref?: Ref<HTMLDivElement>
    /** the network namespaces to show, see `useFilteredNetnses`. */
    netnses: FilteredNetnses
    /** renders the network namespaces to show. */
    children: ReactNode
}

/**
 * Renders an overall view of the shown network namespaces, together with the
 * discovery metadata and a notice when filtering. Without any network
 * namespaces to show, this component renders a notice instead, telling apart
 * the filter matching nothing from nothing having been discovered yet.
 */
export const NetnsOverview = ({ ref, netnses: { candidates, shown, filtering }, children }: NetnsOverviewProps) =>
    <ViewScroller>
        {(shown.length &&
            <div ref={ref} /* so we can take a snapshot */>
                <Metadata />
                {filtering &&
                    <StripedNotice>
                        <FilterIcon color="inherit" style={{ verticalAlign: 'middle' }} />&nbsp;
                        filtering applied
                    </StripedNotice>}
                {children}
            </div>)
            || (candidates.length &&
                <div ref={ref}>
                    <IxTypography format="body-paragraph" textColor="secondary" style={{ margin: 'var(--si-sys-sizing-spacing-y-40, 8px) var(--si-sys-sizing-spacing-x-40, 8px)' }}>
                        <FilterIcon color="inherit" style={{ verticalAlign: 'middle' }} />&nbsp;
                        no matches, please check the filter settings in the sidebar.
                    </IxTypography>
                </div>)
            || <NothingDiscovered ref={ref} />}
    </ViewScroller>
