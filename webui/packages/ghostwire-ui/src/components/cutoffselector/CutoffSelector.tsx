// (c) Siemens AG 2023, 2026
//
// SPDX-License-Identifier: MIT

import { IxSelect, IxSelectItem } from '@siemens/ix-react'

import { type Setting, useSetting } from '../../views/settings/setting'

/** Cutoff always expanding, regardless of the number of elements. */
export const NEVER = 1e6

const cutoffs = [1, 2, 3, 4, 5, 10, 15, 20, 30]


export interface CutoffSelectorProps {
    /** setting storing the selected cutoff number. */
    setting: Setting<number>
    /** element name, such as "route". */
    element: string
    /** plural of the element name, defaulting to the element name with an "s". */
    elements?: string
    /** minimal width in ems */
    em?: number
    /** optional label above the selector. */
    label?: string
    /** optional helper text below the selector. */
    helperText?: string
}

/**
 * Renders a Siemens iX select for choosing up to how many elements to expand
 * a section, or to always collapse (0) or expand (`NEVER`) it.
 */
export const CutoffSelector = ({ setting, element, elements: elems, em: ems, label, helperText }: CutoffSelectorProps) => {

    const [cutoff, setCutoff] = useSetting(setting)

    // Yeah, very poor I18N.
    const elements = elems || `${element}s`

    const em = (ems && ems >= 5) ? ems : 5

    // Keep a stored value outside the predefined cutoffs selectable.
    const options = cutoff > 0 && cutoff !== NEVER && !cutoffs.includes(cutoff)
        ? [...cutoffs, cutoff].sort((a, b) => a - b)
        : cutoffs

    // As iX select values are strings, convert from and to cutoff numbers.
    const handleChange = (value: string | string[]) => {
        const newCutoff = Number(value)
        if (typeof value === 'string' && value !== '' && Number.isFinite(newCutoff)) {
            setCutoff(newCutoff)
        }
    }

    // No enableTopLayer: as of iX 6.0.0, the select then grows while its list
    // is open, pushing the fields below it down (siemens/ix#3037).
    return (
        <IxSelect
            label={label}
            helperText={helperText}
            value={cutoff.toString()}
            hideListHeader
            onValueChange={(event) => handleChange(event.detail)}
            style={{ minWidth: `${em}em` }}
        >
            <IxSelectItem value="0" label="always collapse" />
            {options.map(n =>
                <IxSelectItem
                    key={n}
                    value={n.toString()}
                    label={`${n !== 1 ? 'up to ' : ''}${n} ${n === 1 ? element : elements}`}
                />)}
            <IxSelectItem value={NEVER.toString()} label="show always" />
        </IxSelect>
    )
}
