// (c) Siemens AG 2024
//
// SPDX-License-Identifier: MIT

/**
 * A filter pattern together with its matching options.
 */
export interface FilterPattern {
    /**
     * comma-separated alternative substrings, or a regular expression to
     * match.
     */
    pattern: string
    /** match case-sensitive instead of case-insensitive. */
    isCaseSensitive: boolean
    /** interpret the pattern as a regular expression instead of substrings. */
    isRegexp: boolean
}

/**
 * Returns a predicate function that tests strings against the specified filter
 * pattern: either as (case-insensitive) substring matches, or as a regular
 * expression match. Substring patterns can specify multiple alternative
 * substrings separated by commas, such as "foo, bar" matching either "foo" or
 * "bar"; whitespace around the substrings as well as empty substrings are
 * ignored. A substring pattern without any substrings matches everything. An
 * invalid regular expression never matches.
 *
 * @param fp filter pattern including its matching options.
 */
export const getFilterFn = (fp: FilterPattern) => {
    if (!fp.isRegexp) {
        const fold = (s: string) => fp.isCaseSensitive ? s : s.toLocaleLowerCase()
        const substrings = fp.pattern.split(',')
            .map(substring => fold(substring.trim()))
            .filter(substring => substring)
        if (!substrings.length) {
            return () => true
        }
        return (s: string) => {
            const folded = fold(s)
            return substrings.some(substring => folded.includes(substring))
        }
    }
    try {
        const re = new RegExp(fp.pattern, fp.isCaseSensitive ? "" : "i")
        return (s: string) => re.test(s)
    } catch {
        return () => false
    }
}
