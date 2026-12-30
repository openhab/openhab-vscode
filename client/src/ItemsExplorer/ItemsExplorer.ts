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
    Event,
    EventEmitter,
    extensions,
    TreeDataProvider,
    TreeItem,
    TreeItemCollapsibleState,
    Uri
} from 'vscode'

import { Item } from './Item'
import { ItemsModel } from './ItemsModel'
import * as path from 'path'

/**
 * Produces a tree view of openHAB items
 * collected from REST API
 *
 * @author Kuba Wolanin - Initial contribution
 * @author Patrik Gfeller - Fix TS2322: wrap iconPath strings with Uri.file()
 * @author Patrik Gfeller - Filter NULL and UNDEF states from tree label (#362)
 */
export class ItemsExplorer implements TreeDataProvider<Item> {

    private _onDidChangeTreeData: EventEmitter<any> = new EventEmitter<any>()
    readonly onDidChangeTreeData: Event<any> = this._onDidChangeTreeData.event

    constructor() {
        this.extensionpath = extensions.getExtension("openhab.openhab").extensionPath
    }

    private extensionpath: string

    private model: ItemsModel

    refresh(): void {
        this._onDidChangeTreeData.fire(null)
    }

    public getTreeItem(item: Item): TreeItem {
        const displayState = item.state && item.state !== 'NULL' && item.state !== 'UNDEF' ? item.state : undefined
        return {
            label: (item.label || item.name) + (displayState ? ` (${displayState})` : ''),
            collapsibleState: item.isGroup ? TreeItemCollapsibleState.Collapsed : TreeItemCollapsibleState.None,
            contextValue: this.getViewItem(item),
            iconPath: {
                light: Uri.file(this.getIcon('light', item.type)),
                dark: Uri.file(this.getIcon('dark', item.type))
            }
        };
    }

    /**
     * Used to determine a context value of the TreeItem
     * If viewItem is 'statelessItem' or 'statelessGroup',
     * "Copy State" context menu doesn't show up.
     *
     * @param item Item
     */
    private getViewItem(item: Item): string {
        const type = item.isGroup ? 'Group' : 'Item'
        return item.state ? type : `stateless${type}`
    }

    /**
     * Returns an absolute path to the Item's type icon
     * Note: VS Code doesn't allow to display icons from external source.
     * This is why `item.icon` property is not used there.
     *
     * @param shade 'light' or 'dark' depending on the Color Theme
     * @param name icon's filename
     */
    private getIcon(shade: string, name: string) {
        return path.join(this.extensionpath, 'resources', shade, `${name.toLowerCase()}.svg`)
    }

    public getChildren(item?: Item): Item[] | Thenable<Item[]> {
        if (!item) {
            if (!this.model) {
                this.model = new ItemsModel()
            }

            return this.model.roots
        }

        return this.model.getChildren(item)
    }
}
