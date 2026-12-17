// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

// The building blocks of views and of the living examples in help chapters,
// exported by both "ghostwire-ui" and "ghostwire-ui/help": all components and
// hooks meant to be used inside views, as well as the settings with their
// fields. The parts of the app shell stay
// internal, as the app runs only a single instance of them, places them
// itself, or offers them to views declaratively, see GhostwireView. Only use
// explicit named exports here, so that shell parts never become public by
// accident.

// Tables and layout.
export { Avatar, type AvatarProps } from './components/avatar'
export { Breadboard, type BreadboardProps } from './components/breadboard'
export { Card, type CardProps } from './components/card'
export { CardSection, type CardSectionProps } from './components/cardsection'
export { CardTray, type CardTrayProps } from './components/cardtray'
export { ChapterSkeleton, type ChapterSkeletonProps } from './components/chapterskeleton'
export { Collapse, type CollapseProps } from './components/collapse'
export {
    CompactTable, type SortableColumn, SortableTable, type SortableTableProps, SortLabel, type SortLabelProps,
    TableScroller,
} from './components/compacttable'
export { ErrorNotice, type ErrorNoticeProps, LoadErrorFallback } from './components/errorfallback'
export { Ghost, type GhostProps } from './components/ghost'
export { IdContext, type IdContextProps } from './components/idcontext'
export { Markdown, type MarkdownProps } from './components/markdown'
export { Property, PropertyGrid, type PropertyProps } from './components/propertygrid'
export { StripedNotice, type StripedNoticeProps } from './components/stripednotice'
export {
    type ContaineeFilter, type FilteredNetnses, NetnsOverview, type NetnsOverviewProps, NothingDiscovered,
    type NothingDiscoveredProps, useContaineeFilter, useFilteredNetnses, ViewScroller,
} from './views/common'

// Discovery data.
export { Address, type AddressProps } from './components/address'
export { IpAddressLifetime } from './components/address/IpAddressAndPrefix'
export { Capability, type CapabilityProps } from './components/capability'
export { ContaineeBadge, type ContaineeBadgeProps, ProcessGroupList } from './components/containeebadge'
export { ContaineeDetails, type ContaineeDetailsProps } from './components/containeedetails'
export { CPUList, type CPUListProps } from './components/cpulist'
export { DetailedContainees, type DetailedContaineesProps } from './components/detailedcontainees'
export { Metadata } from './components/metadata'
export { NamespaceContainees, type NamespaceContaineesProps } from './components/namespacecontainees'
export { Neighborhood, type NeighborhoodProps } from './components/neighborhood'
export { neighborhoodServices } from './utils/neighborhood'
export { NetnsBreadboard, type NetnsBreadboardProps, type NetworkNamespaceProp } from './components/netnsbreadboard'
export { NetnsContaineeBadges, type NetnsContaineeBadgesProps } from './components/netnscontaineebadges'
export { NetnsDetailCard, type NetnsDetailCardProps } from './components/netnsdetailcard'
export { NetnsPlainCard, type NetnsPlainCardProps } from './components/netnsplaincard'
export { NifAddressList, type NifAddressListProps } from './components/nifaddresslist'
export { NifBadge, type NifBadgeProps } from './components/nifbadge/NifBadge'
export { nifHWIcon, NifHWIcon, type NifTypeIcon } from './components/nifhwicon'
export { type NifHWIconProps } from './components/nifhwicon/NifHWIcon'
export { nifIcon, NifIcon } from './components/nificon'
export { type NifIconProps } from './components/nificon/NifIcon'
export { NifInfo, type NifInfoProps } from './components/nifinfomodal'
export { NifNavigator, type NifNavigatorProps } from './components/nifnavigator'
export { NifTree, type NifTreeProps } from './components/niftree'
export { ForwardPortTable, OpenPortTable, type PortTableProps, TransportPortTable } from './components/porttable'
export { ServingContainees } from './components/porttable/ServingContainees'
export { ProcessDetails, type ProcessDetailsProps } from './components/procdetails'
export { ProcessInfo, type ProcessInfoProps } from './components/processinfo'
export { ProjectCard, type ProjectCardProps } from './components/projectcard'
export { RelatedNif, type RelatedNifProps } from './components/relatednif'
export { Route, type RouteProps } from './components/route'
export { SchedulerInfo, type SchedulerInfoProps } from './components/schedinfo'
export { TargetCapture, type TargetCaptureProps } from './components/targetcapture'
export { TunTapProperties, type TunTapPropertiesProps } from './components/tuntapproperties'
export { VxlanProperties, type VxlanPropertiesProps } from './components/vxlanproperties'
export { type Wire, Wiring, type WiringProps } from './components/wiring'

// Links and controls.
export { ExtLink, type ExtLinkProps } from './components/extlink'
export { FilterInput, type FilterInputProps, type FilterPattern } from './components/filterinput'
export { IconLink, type IconLinkProps } from './components/iconlink'
export { NifCheckbox, type NifCheckboxProps } from './components/nifcheckbox'
export { RefreshButton } from './components/refreshbutton'
export { SmartA, type SmartAProps } from './components/smarta'
export { Tooltip, type TooltipPlacement, type TooltipProps } from './components/tooltip'

// Settings and their fields, see also GhostwireAppConfig.settings.
export { CutoffSelector, type CutoffSelectorProps, NEVER } from './components/cutoffselector'
export { type DisplaySettings, useDisplaySettings } from './views/settings/display'
export {
    RadioField, type RadioFieldOption, type RadioFieldProps, type RadioFieldSettingProps, type RadioFieldValueProps,
    ToggleField, type ToggleFieldProps,
} from './views/settings/fields'
export {
    defineSetting, type Setting, type SettingOptions, useSetting, useSettingValue,
} from './views/settings/setting'

// Generic hooks.
export { useContextualId } from './components/idcontext'
export { useImageLuminance } from './hooks/imageluminance'
export { useInterval } from './hooks/interval'
export { useMediaQuery } from './hooks/mediaquery'
export { useResizeObserver } from './hooks/resizeobserver'
