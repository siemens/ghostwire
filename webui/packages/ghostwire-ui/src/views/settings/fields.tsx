// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import { type PrimitiveAtom, useAtom } from 'jotai'

import { IxCustomField, IxRadio, IxRadioGroup, IxToggle } from '@siemens/ix-react'

export interface ToggleFieldProps {
    /** atom of the setting whether to show something. */
    atom: PrimitiveAtom<boolean>
    /** short label naming what to show or hide. */
    label: string
    /** optional helper text below the toggle. */
    helperText?: string
}

/**
 * Renders a Siemens iX toggle with its label and optional helper text for a
 * setting to show or hide something.
 */
export const ToggleField = ({ atom, label, helperText }: ToggleFieldProps) => {
    const [checked, setChecked] = useAtom(atom)
    // ix-custom-field doesn't label its slotted control, so the toggle needs
    // its own accessible name.
    return <IxCustomField label={label} helperText={helperText}>
        <IxToggle
            checked={checked}
            textOn="shown"
            textOff="hidden"
            aria-label={label}
            onCheckedChange={(event) => setChecked(event.detail)}
        />
    </IxCustomField>
}

export interface RadioFieldProps {
    /** label of the radio group. */
    label: string
    /** optional helper text below the radio buttons. */
    helperText?: string
    /** value of the selected option. */
    value: string
    /** the options to choose from. */
    options: { value: string, label: string }[]
    /** lays out the options in a row instead of a column. */
    row?: boolean
    /** called with the value of the option selected by the user. */
    onChange: (value: string) => void
}

/**
 * Renders a group of Siemens iX radio buttons with its label and optional
 * helper text for choosing exactly one of a few options.
 */
export const RadioField = ({ label, helperText, value, options, row, onChange }: RadioFieldProps) =>
    <IxRadioGroup
        label={label}
        helperText={helperText}
        value={value}
        direction={row ? 'row' : 'column'}
        onValueChange={(event) => onChange(event.detail)}
    >
        {options.map(option =>
            <IxRadio key={option.value} value={option.value} label={option.label} />)}
    </IxRadioGroup>
