// (c) Siemens AG 2023, 2026
//
// SPDX-License-Identifier: MIT

/** Return last path component of first command line element. */
export const command = (cmdline: string[]) => {
    const name = cmdline[0].split('/')
    return name[name.length - 1] + ' ' + cmdline.slice(1).join(' ')
}
