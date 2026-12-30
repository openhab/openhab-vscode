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
import { IChannel } from './IChannel'
import * as _ from 'lodash'

/**
 * Wraps an openHAB channel for display in the Things explorer.
 *
 * @author Patrik Gfeller - Add class author header
 */
export class Channel {

    constructor(private channel: IChannel) {
    }

    public get treeItemType(): string {
        return 'channel'
    }

    public get label(): string {
        return this.channel.label ? this.channel.label : this.id
    }

    public get id(): string {
        return this.channel.id
    }

    public get itemType(): string {
        return this.channel.itemType
    }

    public get uid(): string {
        return this.channel.uid
    }

    public get kind(): string {
        return this.channel.kind
    }

    public get binding(): string {
        return this.uid.split(':')[0]
    }

    public get linkedItems(): string[] {
        return this.channel.linkedItems
    }

}