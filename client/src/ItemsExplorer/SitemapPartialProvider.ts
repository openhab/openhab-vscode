/*
 * Copyright (c) 2010-2026 Contributors to the openHAB project
 *
 * See the NOTICE file(s) distributed with this work for additional information.
 *
 * This program and the accompanying materials are made available under the
 * terms of the Eclipse Public License 2.0 which is available at
 * http://www.eclipse.org/legal/epl-2.0
 *
 * SPDX-License-Identifier: EPL-2.0
 */
import {
    SnippetString,
    window
} from 'vscode'

import { Item } from './Item'

const SNIPPET_TEMPLATE = (item: Item): SnippetString => {
    let snippet = 'Default item=' + item.name + (item.label ? ` label="${item.label}"` : '')

    if (item.members.length) {
        let members = item.members.map(member => `Default item=${member.name} label="${member.label || ''}"`)
        snippet = `
Text item=${item.name} label="${item.label}" icon="${item.category || 'none'}" {
    ${members.join('\n    ')}
}`
    }
    return new SnippetString(snippet)
}

/**
 * Creates a dynamic snippet for a sitemap
 *
 * @author Kuba Wolanin - Initial contribution
 */
export class SitemapPartialProvider {

    constructor(private item: Item) {
    }

    /**
     * Creates a dynamic sitemap partial snippet based on Item's properties.
     * Note: this will insert the snippet only if
     * currently open file has a `sitemap` extension.
     */
    public addToSitemap() {
        let editor = window.activeTextEditor
        let document = editor.document

        if (document.fileName.endsWith('sitemap')) {
            editor.insertSnippet(SNIPPET_TEMPLATE(this.item), editor.selection.active)
        } else {
            window.showInformationMessage('Please open "*.sitemap" file in the editor to add a new snippet.')
        }
    }
}
