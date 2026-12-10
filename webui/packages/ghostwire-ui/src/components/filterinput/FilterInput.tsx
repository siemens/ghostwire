// (c) Siemens AG 2024, 2026
//
// SPDX-License-Identifier: MIT

import React, { useMemo, useState } from 'react'
import { debounce } from '../../utils/debounce'

import styled from '@emotion/styled'
import { IxIconButton, IxIconToggleButton, IxInput } from '@siemens/ix-react'
import { iconClear } from '@siemens/ix-icons/icons'

import { CaseIconUrl } from '../../icons/Case'
import { RegexpIconUrl } from '../../icons/Regexp'
import { noSpellcheckRef } from '../../utils'
import { type FilterPattern } from './filter'

const FilterRow = styled('div')(() => ({
    display: 'flex',
    alignItems: 'flex-start',
    gap: 'var(--si-sys-sizing-spacing-x-20, 4px)',
    width: '100%',
    '& > ix-input': {
        flexGrow: 1,
        minWidth: 0,
    },
}))

export interface FilterInputProps {
    /**
     * an optional filter pattern, including the matching options, such as
     * case-sensitive and interpretation of the pattern as a regexp instead of
     * verbatim (comma-separated) substrings.
     */
    filterPattern?: FilterPattern
    /**
     * callback that is called whenever the filter pattern or its options
     * changes; this callback already is debounced.
     * 
     * @param fp filter patting including options.
     * @returns void
     */
    onChange: (fp: FilterPattern) => void
    /**
     * callback when the Enter key is pressed.
     * 
     * @returns void
     */
    onEnter?: () => void
    /** pattern change callback debounce wait in milliseconds. */
    debounceWait?: number
    /**
     * an optional React reference (object) that will be set to the iX input
     * element of the filter pattern. As the iX input doesn't delegate its
     * focus to its native input element, focus it using its `focusInput()`
     * method instead of `focus()`.
     */
    focusRef?: React.RefObject<HTMLIxInputElement | null>
}

/**
 * `FilterInput` renders a Siemens iX input for a filter pattern, with a button
 * for clearing the pattern, as well as toggle buttons for case-sensitive
 * matching and for interpreting the pattern as a regular expression. Invalid
 * regular expressions get indicated.
 */
export const FilterInput = ({ filterPattern, onChange, debounceWait = 300, focusRef, onEnter }: FilterInputProps) => {

    const [pattern, setPattern] = useState('')
    const [isCaseSensitive, setCaseSensitive] = useState(false)
    const [isRegexp, setRegexp] = useState(false)

    const [prevFilterPattern, setPrevFilterPattern] = useState<FilterPattern>()
    if (filterPattern?.pattern !== prevFilterPattern?.pattern
        || filterPattern?.isCaseSensitive !== prevFilterPattern?.isCaseSensitive
        || filterPattern?.isRegexp !== prevFilterPattern?.isRegexp) {
        setPrevFilterPattern(filterPattern)
        setPattern(filterPattern?.pattern || '')
        setCaseSensitive(!!filterPattern?.isCaseSensitive)
        setRegexp(!!filterPattern?.isRegexp)
    }

    const debouncedOnChange = useMemo(
        () => debounce((fp: FilterPattern) => onChange?.(fp), debounceWait),
        [onChange, debounceWait])

    const inputRef = useMemo(() => noSpellcheckRef(focusRef), [focusRef])

    const change = (fp: FilterPattern) => {
        setPattern(fp.pattern)
        setCaseSensitive(fp.isCaseSensitive)
        setRegexp(fp.isRegexp)
        debouncedOnChange(fp)
    }

    const handleEnter = (event: React.KeyboardEvent) => {
        if (event.key !== 'Enter' || !onEnter) {
            return
        }
        onEnter()
    }

    // If the pattern is to be used as a regular expression, do a dry run in
    // order to determine whether the regexp pattern is valid or not. We later
    // use this to control the text input field's error indication.
    let regexpError = false
    if (isRegexp) {
        try {
            new RegExp(pattern)
        } catch {
            regexpError = true
        }
    }

    return <FilterRow>
        <IxInput
            ref={inputRef}
            placeholder="filter"
            value={pattern}
            // iX inputs indicate being invalid by this class.
            className={regexpError ? 'ix-invalid' : undefined}
            invalidText={regexpError ? 'invalid regular expression' : undefined}
            onValueChange={(event) => change({ pattern: event.detail, isCaseSensitive, isRegexp })}
            onKeyDown={handleEnter}
        >
            <IxIconButton
                slot="end"
                variant="subtle-tertiary"
                size="16"
                icon={iconClear}
                aria-label="clear filter"
                style={{ visibility: pattern ? 'visible' : 'hidden' }}
                onClick={() => change({ pattern: '', isCaseSensitive, isRegexp })}
            />
        </IxInput>
        <IxIconToggleButton
            variant="subtle-tertiary"
            icon={CaseIconUrl}
            aria-label="match case"
            pressed={isCaseSensitive}
            onPressedChange={(event) => change({ pattern, isCaseSensitive: event.detail, isRegexp })}
        />
        <IxIconToggleButton
            variant="subtle-tertiary"
            icon={RegexpIconUrl}
            aria-label="regular expression"
            pressed={isRegexp}
            onPressedChange={(event) => change({ pattern, isCaseSensitive, isRegexp: event.detail })}
        />
    </FilterRow>
}

export default FilterInput
