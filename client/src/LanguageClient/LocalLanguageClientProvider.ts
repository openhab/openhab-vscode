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
import { Disposable, workspace } from 'vscode'

import {
    LanguageClient,
    LanguageClientOptions,
    TransportKind,
    ServerOptions,
    ErrorAction,
    CloseAction,
} from 'vscode-languageclient'

import * as path from 'path'

/**
 * Starts and manages the local openHAB language server client.
 *
 * @author Samuel Brucksch - Initial contribution (#122)
 * @author Patrik Gfeller - Enforce source header conventions
 */
export class LocalLanguageClientProvider {
    constructor() {}

    public connect(context): Disposable {
        // The debug options for the server
        // --inspect=6009: runs the server in Node's Inspector mode so VS Code can attach to the server for debugging
        const debugOptions = { execArgv: ['--nolazy', '--inspect=6009'] }

        const serverModule = context.asAbsolutePath(path.join('serverJS', 'out', 'LSPServer.js'))

        // If the extension is launched in debug mode then the debug server options are used
        // Otherwise the run options are used
        const serverOptions: ServerOptions = {
            run: {
                module: serverModule,
                transport: TransportKind.ipc,
            },
            debug: {
                module: serverModule,
                transport: TransportKind.ipc,
                options: debugOptions,
            },
        }

        const extensions = ['things', 'items', 'rules', 'script', 'sitemap', 'persist']
        const clientOptions: LanguageClientOptions = {
            documentSelector: [{ scheme: 'file', language: 'openhab', pattern: `**/*.{${extensions.join(',')}}` }],
            synchronize: {
                configurationSection: 'openhab',
                fileEvents: workspace.createFileSystemWatcher('**/.clientrc'),
            },
            // Disable the default error handler
            errorHandler: {
                error: () => ErrorAction.Continue,
                closed: () => CloseAction.DoNotRestart,
            },
        }

        // Create the language client and start the client.
        const lc = new LanguageClient('openhabLanguageServer', 'openHAB Language Server', serverOptions, clientOptions)
        return lc.start()
    }
}
