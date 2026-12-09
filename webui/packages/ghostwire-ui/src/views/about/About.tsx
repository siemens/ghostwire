// (c) Siemens AG 2023, 2026
//
// SPDX-License-Identifier: MIT


import styled from '@emotion/styled'

import { typography } from '../../utils/typography'
import { Brand } from '../../components/brand'
import { BrandIcon } from '../../components/brandicon'
import { useBranding } from '../../components/branding'
import { Markdown } from '../../components/markdown'
import { useDiscovery } from "../../components/discovery"


// As the "about" markdown text is very short, we don't import it lazily, but
// directly and thus synchronously (for a suitable definition of "synchronous").
import AboutMDX from './About.mdx'
import { useDynVars } from '../../components/dynvars'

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

const AboutView = styled('div')(({ theme }) => ({
    margin: theme.spacing(2),
    flex: 1,
    overflow: 'auto',
}))

const LegalLinks = styled('ul')(({ theme }) => ({
    ...typography(theme.typography.body1),
    // like the links in the about content.
    '& a, & a:visited': { color: theme.palette.primary.main },
}))

export interface AboutProps {
    /**
     * optionally renders only the about content or only the legal links;
     * otherwise, renders the about content followed by the legal links.
     */
    section?: 'about' | 'legal'
}

/*
 * Render version and help information about this web application, using
 * either the default or the branding's about content, followed by any legal
 * links of the branding.
 */
export const About = ({ section }: AboutProps) => {
    const { about, links } = useBranding()
    return (
        <AboutView>
            {section !== 'legal' &&
                <Markdown mdx={about ?? AboutMDX} shortcodes={{ Brand, BrandIcon, AppVersion, DiscoveryMetadata, CaptureMode }} />}
            {section !== 'about' && links.length > 0 &&
                <LegalLinks aria-label="legal information">
                    {links.map(({ label, href }) =>
                        <li key={href}>
                            <a href={href} target="_blank" rel="noopener noreferrer">{label}</a>
                        </li>)}
                </LegalLinks>}
        </AboutView>
    )
}

export default About
