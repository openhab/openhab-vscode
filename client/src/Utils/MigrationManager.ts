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
import * as vscode from 'vscode'
import { UpdateNoticePanel } from '../WebViews/UpdateNoticePanel'
import { OH_GLOBALSTATE_KEYS } from './types'

/**
 * Provides helper methods and checks for a comfortable and guied migration on updates
 *
 * @author Jerome Luckenbach - Initial contribution
 */
export class MigrationManager {

    static updateCheck(context: vscode.ExtensionContext) {
        let currentVersion = context.globalState.get(OH_GLOBALSTATE_KEYS.extensionVersion)
        let packageJSON = vscode.extensions.getExtension('openhab.openhab').packageJSON

        if(packageJSON.version != currentVersion){
            UpdateNoticePanel.createOrShow(context.extensionUri)
            context.globalState.update(OH_GLOBALSTATE_KEYS.extensionVersion, packageJSON.version)
        }

    }

}
