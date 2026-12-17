// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import { IxCustomField, IxRadio, IxRadioGroup, IxToggle } from '@siemens/ix-react'

import { type Setting, useSetting } from './setting'

export interface ToggleFieldProps {
    /** setting whether to show something. */
    setting: Setting<boolean>
    /** short label naming what to show or hide. */
    label: string
    /** optional helper text below the toggle. */
    helperText?: string
}

/**
 * Renders a Siemens iX toggle with its label and optional helper text for a
 * setting to show or hide something.
 */
export const ToggleField = ({ setting, label, helperText }: ToggleFieldProps) => {
    const [checked, setChecked] = useSetting(setting)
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

/** An option of a `RadioField`. */
export interface RadioFieldOption<T extends string> {
    /** value of the option. */
    value: T
    /** label of the option's radio button. */
    label: string
}

interface RadioFieldCommonProps<T extends string> {
    /** label of the radio group. */
    label: string
    /** optional helper text below the radio buttons. */
    helperText?: string
    /** the options to choose from. */
    options: readonly RadioFieldOption<T>[]
    /** lays out the options in a row instead of a column. */
    row?: boolean
}

/** Properties of a `RadioField` choosing a value passed in. */
export interface RadioFieldValueProps<T extends string> extends RadioFieldCommonProps<T> {
    /** value of the selected option. */
    value: T
    /** called with the value of the option selected by the user. */
    onChange: (value: T) => void
    setting?: never
}

/** Properties of a `RadioField` choosing the value of a setting. */
export interface RadioFieldSettingProps<T extends string> extends RadioFieldCommonProps<T> {
    /** setting with the value of the selected option. */
    setting: Setting<T>
    value?: never
    onChange?: never
}

export type RadioFieldProps<T extends string = string> = RadioFieldValueProps<T> | RadioFieldSettingProps<T>

const RadioGroup = <T extends string>({ label, helperText, value, options, row, onChange }: RadioFieldValueProps<T>) =>
    <IxRadioGroup
        label={label}
        helperText={helperText}
        value={value}
        direction={row ? 'row' : 'column'}
        onValueChange={(event) => onChange(event.detail as T)}
    >
        {options.map(option =>
            <IxRadio key={option.value} value={option.value} label={option.label} />)}
    </IxRadioGroup>

const SettingRadioGroup = <T extends string>({ setting, ...props }: RadioFieldSettingProps<T>) => {
    const [value, setValue] = useSetting(setting)
    return <RadioGroup {...props} value={value} onChange={setValue} />
}

/**
 * Renders a group of Siemens iX radio buttons with its label and optional
 * helper text for choosing exactly one of a few options: either of a setting,
 * or of a value passed in together with a change handler, such as for
 * choices mapping onto several settings.
 */
export const RadioField = <T extends string = string>(props: RadioFieldProps<T>) =>
    props.setting !== undefined
        ? <SettingRadioGroup {...props as RadioFieldSettingProps<T>} />
        : <RadioGroup {...props as RadioFieldValueProps<T>} />
