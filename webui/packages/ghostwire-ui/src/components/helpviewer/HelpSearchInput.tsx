// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import React from 'react'

import { IconButton, InputAdornment, TextField } from '@mui/material'

import SearchIcon from '../../icons/ix/Search'
import ClearIcon from '../../icons/ix/Clear'

export interface HelpSearchInputProps {
    /** search query. */
    value: string
    /** called with the changed search query. */
    onChange: (query: string) => void
    /** optional callback when the Enter key is pressed. */
    onEnter?: () => void
    /** optional React reference that gets set to the text input element. */
    inputRef?: React.Ref<HTMLInputElement>
}

/**
 * `HelpSearchInput` renders a text input for searching the help, with a
 * button for clearing the search query.
 */
export const HelpSearchInput = ({ value, onChange, onEnter, inputRef }: HelpSearchInputProps) =>
    <TextField
        placeholder="search help"
        value={value}
        size="small"
        variant="standard"
        fullWidth
        inputRef={inputRef}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
            if (event.key === 'Enter' && onEnter) {
                onEnter()
            } else if (event.key === 'Escape' && value) {
                event.stopPropagation()
                onChange('')
            }
        }}
        slotProps={{
            htmlInput: {
                'aria-label': 'search help',
                spellCheck: false,
            },
            input: {
                startAdornment: <InputAdornment position="start">
                    <SearchIcon fontSize="small" />
                </InputAdornment>,
                endAdornment: <IconButton
                    aria-label="clear search"
                    sx={{ visibility: value ? 'visible' : 'hidden' }}
                    onClick={() => onChange('')}
                    size="small"
                >
                    <ClearIcon fontSize="small" />
                </IconButton>,
            },
        }}
    />

export default HelpSearchInput
