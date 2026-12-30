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
    CancellationToken,
    CompletionItem,
    CompletionItemKind,
    CompletionItemProvider,
    Position,
    TextDocument,
    workspace
} from 'vscode'

import { Item } from './Item'
import { ItemsModel } from './ItemsModel'
import * as _ from 'lodash'
import { ConfigManager } from '../Utils/ConfigManager'
import { OH_CONFIG_PARAMETERS } from '../Utils/types'

/**
 * Produces a list of openHAB items completions
 * collected from REST API
 *
 * @author Kuba Wolanin - Initial contribution
 */
export class ItemsCompletion implements CompletionItemProvider {

    constructor() {
    if (this.model) {
        return
        }
    this.model = new ItemsModel()
}

    private model: ItemsModel

    public provideCompletionItems(document: TextDocument, position: Position, token: CancellationToken): Thenable<CompletionItem[]> {
        return new Promise((resolve, reject) => {
            if (!ConfigManager.get(OH_CONFIG_PARAMETERS.useRestApi)) {
                reject()
                return
            }
            this.model.completions.then(completions => {
                resolve(completions.map((item: Item) => {
                    let completionItem = _.assign(new CompletionItem(item.name), {
                        kind: CompletionItemKind.Variable,
                        detail: item.type,
                        documentation: this.getDocumentation(item)
                    })

                    return completionItem
                }))
            })
        })
    }

    /**
     * Generates a documentation string for the IntelliSense auto-completion
     * Contains Item's label, state, tags and group names.
     * @param item openHAB Item
     */
    private getDocumentation(item: Item): string {
        let label = item.label ? item.label + ' ' : ''
        let state = item.state ? '(' + item.state + ')' : ''
        let tags = item.tags.length && 'Tags: ' + item.tags.join(', ')
        let groupNames = item.groupNames.length && 'Groups: ' + item.groupNames.join(', ')
        let documentation: string[] = [
            label + state,
            tags,
            groupNames
        ]

        return _.compact(documentation).join('\n')
    }
}
