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
import { Channel } from './Channel'

/**
 * Interface describing an openHAB Thing structure
 *
 * @author Kuba Wolanin - Initial contribution
 */
export interface IThing {

    statusInfo?: { status: string; statusDetail: string }

    editable?: boolean

    label?: string

    configuration?: any

    properties?: any

    UID?: string

    thingTypeUID?: string

    channels?: Channel[]
}