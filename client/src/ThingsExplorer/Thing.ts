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
import { IThing } from './IThing'
import { Channel } from './Channel'
import * as _ from 'lodash'

/**
 * Wraps an openHAB Thing for display in the Things explorer.
 *
 * @author Patrik Gfeller - Add class author header
 */
export class Thing {

    constructor(private thing: IThing) {
    }

    public get treeItemType(): string {
        return 'thing'
    }

    public get label(): string {
        return this.thing.label
    }

    public get UID(): string {
        return this.thing.UID
    }

    public get id(): string {
        return this.UID
    }

    public get binding(): string {
        return this.UID.split(':')[0]
    }

    public get hasChannels(): boolean {
        return this.thing.channels.length > 0
    }

    public get channels(): Channel[] {
        return this.thing.channels
    }

    public get isOnline(): boolean {
        return this.thing.statusInfo.status === 'ONLINE'
    }
}