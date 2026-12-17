// (c) Siemens AG 2023, 2026
//
// SPDX-License-Identifier: MIT


import styled from '@emotion/styled'

import { Brand } from '../../components/brand'
import { BrandIcon } from '../../components/brandicon'
import { type AboutTab, useBranding } from '../../components/branding'
import { Markdown } from '../../components/markdown'
import { useDiscovery } from "../../components/discovery"
import { useDynVars } from '../../components/dynvars'
import { OverlayTabContent } from '../../components/overlaytabcontent'

// MDX "shortcode" component rendering the discovery data creator identifier and
// version, if available. 
const DiscoveryMetadata = () => {
    const discovery = useDiscovery()
    return (<>
        {discovery.metadata
            ? `${discovery.metadata["creator-id"]} ${discovery.metadata['creator-version']}`
            : <>(<em>please refresh discovery data</em>)</>}
    </>)
}

const CaptureMode = () => {
    const { enableMonolith } = useDynVars()
    return <>{enableMonolith ? 'enabled ' : 'service not available'}</>
}

// MDX "shortcode" component rendering the web app version.
const AppVersion = () => <span>{useBranding().version}</span>

// Indents the about content from the tabs.
const AboutView = styled(OverlayTabContent)(({ theme }) => ({
    paddingInlineStart: theme.spacing(2),
}))

const TabLinks = styled('ul')(({ theme }) => ({
    ...theme.typography.body1,
    // like the links in the about content.
    '& a, & a:visited': { color: theme.palette.primary.main },
}))

const shortcodes = { Brand, BrandIcon, AppVersion, DiscoveryMetadata, CaptureMode }

export interface AboutProps {
    /** the tab of the About dialog to render. */
    tab: AboutTab
}

/*
 * Renders a tab of the About dialog: its MDX content, such as version and help
 * information about this web application, followed by its links.
 */
export const About = ({ tab: { label, content, links } }: AboutProps) => (
    <AboutView label={label}>
        {content && <Markdown mdx={content} shortcodes={shortcodes} />}
        {!!links?.length &&
            <TabLinks aria-label={label}>
                {links.map(({ label, href }) =>
                    <li key={href}>
                        <a href={href} target="_blank" rel="noopener noreferrer">{label}</a>
                    </li>)}
            </TabLinks>}
    </AboutView>
)
