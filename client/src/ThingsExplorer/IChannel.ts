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
/**
 * Describes a channel exposed by an openHAB Thing.
 *
 * @author Kuba Wolanin - Initial contribution (#49)
 */
export interface IChannel {

    linkedItems?: any[]

    uid?: string

    id?: string

    channelTypeUID?: string

    itemType?: string

    kind?: string

    label?: string

    description?: string

    defaultTags?: string[]

    properties?: object

    configuration?: object

}