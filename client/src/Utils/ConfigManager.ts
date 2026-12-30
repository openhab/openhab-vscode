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
import { OH_CONFIG_DEPRECATED, OH_CONFIG_PARAMETERS, OH_MESSAGESTRINGS } from './types'
import * as utils from './Utils'

/**
 * Handles the extension configuration.
 * Provides additional logic for config changes and deprecated parameters.
 *
 * @author Jerome Luckenbach - Initial contribution
 * @author Patrik Gfeller - Replace axios with native fetch (#332)
 *
 */
export class ConfigManager {
    private static instance: ConfigManager | undefined

    private currentConfig: vscode.WorkspaceConfiguration

    private static ENCODING_MATCH: RegExp = /^(username|password)$/

    private deprecationWarningShown: boolean
    private static DEPRECATION_WARNING_MESSAGE = `You are using deprecated config values for the openHAB Extension!\n
Those values are still used for the moment, but will be removed in newer extension versions.\n
Please take a look at the current extension settings\nand update to the new config parameters and also remove the deprecated ones.`

    /**
     * Initialize the ConfigManager
     */
    private constructor() {
        this.deprecationWarningShown = false
        this.updateConfig()

        let deprecatedParameters = this.hasDeprecatedParameters()

        if (deprecatedParameters) {
            if (Array.isArray(deprecatedParameters)) {
                deprecatedParameters.forEach((parameter) => {
                    utils.appendToOutput(`Usage of deprecated config => openhab.${parameter} <= detected.`)
                })
            }

            this.showDeprecationWarning()
        }
    }

    /**
     * Returns the ConfigManager instance and instanciates it before if not yet available
     * @returns {ConfigManager} The ConfigManager instance
     */
    private static getInstance(): ConfigManager {
        // Create a new instance if there is none available yet
        if (!ConfigManager.instance) {
            ConfigManager.instance = new ConfigManager()
        }

        return ConfigManager.instance
    }

    /**
     * Fetch and store the latest WorkspaceConfiguration
     */
    private updateConfig() {
        this.currentConfig = vscode.workspace.getConfiguration('openhab')
        console.log('Update Config Manager')
    }

    /**
     * Searches and returns a config value or null
     *
     * @param configParameter The parameter to search for. Can be used with OH_CONFIG_PARAMETERS constant.
     * @returns The config value or null
     */
    public static get(configParameter: string): string | number | boolean | null {
        let config = ConfigManager.getInstance().currentConfig

        // Check if current parameter is available
        if (config.has(configParameter) && config.get(configParameter) !== null) {
            // Double check if auth token is available and valid
            if (configParameter == OH_CONFIG_PARAMETERS.connection.authToken && !ConfigManager.tokenAuthAvailable())
                return null

            return config.get(configParameter)
        }

        // If no current Parameter is available, check if a deprecated parameter is available
        let parameterObject = configParameter.split('.')
        let parameter = parameterObject[parameterObject.length - 1]
        let returnValue = null // Return null if nothing is found at all

        // Use deprecated version as return value
        switch (parameterObject[0]) {
            case 'connection':
                returnValue = this.checkAndGet(config, parameter)
                break
            case 'consoleCommand':
                returnValue = this.checkAndGet(config, OH_CONFIG_DEPRECATED.karafCommand)
                break
            case 'languageserver':
                switch (parameter) {
                    case 'remoteEnabled':
                        returnValue = this.checkAndGet(config, OH_CONFIG_DEPRECATED.remoteLspEnabled)
                        break
                    case 'remotePort':
                        returnValue = this.checkAndGet(config, OH_CONFIG_DEPRECATED.remoteLspPort)
                        break
                }
                break
        }

        // Output a warning with a "Dismiss" button to prevent warning from showing too often
        // Skip warning for default-only values (e.g., empty username/password from manifest defaults)
        const isDefaultUsernamePassword = /^(username|password)$/.test(parameter) && returnValue === ''
        if (returnValue !== null && !isDefaultUsernamePassword) {
            utils.appendToOutput(`Usage of deprecated config => openhab.${parameter} <= detected.`)
        }

        return returnValue
    }

    /**
     * Checks if ther is an authToken property available and valid
     * @returns {boolean} true when tokenAuth is available and useable, false otherwise
     */
    public static tokenAuthAvailable(): boolean {
        let tokenResult = ConfigManager.getInstance().currentConfig.get(OH_CONFIG_PARAMETERS.connection.authToken, null)
        return !tokenResult || tokenResult === '' ? false : true
    }

    /**
     * Checks if a parameter is available in the given config and if it has a value and returns it.
     * Also encodes needed parameters directly
     * @param config The workspace configuration to search in
     * @param parameter The parameter to search for
     * @returns The configuration value, the encoded configuration value when needed or null
     */
    private static checkAndGet(
        config: vscode.WorkspaceConfiguration,
        parameter: string
    ): string | number | boolean | null {
        if (config.has(parameter) && config.get(parameter) !== null) {
            // Encode basic auth credentials
            if (parameter.match(ConfigManager.ENCODING_MATCH)) return encodeURIComponent(config.get(parameter))

            return config.get(parameter)
        }

        return null
    }

    /**
     * Updates an openHAB specific config parameter.
     */
    public static update(configParameter: string, value: any, target?: vscode.ConfigurationTarget) {
        let config = vscode.workspace.getConfiguration('openhab')

        if (config.has(configParameter)) {
            if (target == undefined) {
                config.update(configParameter, value)
            } else {
                config.update(configParameter, value, target)
            }

            ConfigManager.getInstance().updateConfig()
        }
    }

    /**
     * Watches for configuration changes and updates or reacts to openHAB config related changes.
     *
     * @param context The extension context
     */
    public static attachConfigChangeWatcher(context) {
        let instance = ConfigManager.getInstance()

        // Subscribe to all configuration changed events
        context.subscriptions.push(
            vscode.workspace.onDidChangeConfiguration((e) => {
                if (e.affectsConfiguration('openhab')) {
                    instance.updateConfig()
                }

                // Check for api token changes and check if a valid apitoken has been set.
                // Output an error ortherwise
                if (e.affectsConfiguration('openhab.connection.authToken')) {
                    console.debug(`Auth token config has been changed. Validating token now.`)

                    const token = instance.currentConfig.get(OH_CONFIG_PARAMETERS.connection.authToken, null)

                    fetch(utils.getHost() + '/rest/auth/apitokens', {
                        headers: { 'X-OPENHAB-TOKEN': `${token}` },
                    })
                        .then((response) => {
                            if (!response.ok)
                                throw Object.assign(new Error(response.statusText), { status: response.status })
                            utils.appendToOutput(`Newly configured auth token validated successfully!`)
                        })
                        .catch((error) => {
                            if (error.status === 401) {
                                console.error(`Could not validate configured auth token.`, error)
                                utils.appendToOutput(`Could not validate configured auth token.`)
                                ConfigManager.getInstance().handleConfigError(
                                    error,
                                    `Could not validate configured auth token.`
                                )
                            } else {
                                utils.handleRequestError(error)
                            }
                        })
                }

                // Refresh treeviews when a openHAB connection related setting has changed
                if (e.affectsConfiguration('openhab.connection')) {
                    console.debug('openHAB Extension configuration has changed.')
                    vscode.commands.executeCommand('openhab.command.refreshEntry')
                }
            })
        )
    }

    /**
     * Generate an error message and provide some options for solving the error
     *
     * @param err The current error
     * @param message The specific error message
     * @param baseMessage The base message available for overwriting the title
     */
    private async handleConfigError(
        err,
        message: string = OH_MESSAGESTRINGS.moreInfo,
        baseMessage: string = OH_MESSAGESTRINGS.errors.configValidation
    ) {
        // Show error message with action buttons
        const showOutput = 'Show Output'

        const result = await vscode.window.showErrorMessage(`${baseMessage}\n\n${message}`, showOutput)
        if (result === showOutput) {
            utils.getOutputChannel().show()
        }
        return result
    }

    /**
     * Check the current config for deprecated and used parameters
     * @returns An array of deprecated parameter strings or a boolean
     * @note Only parameters explicitly set at the workspace level are considered
     *       deprecated. Parameters set at global or folder level (defaults) are
     *       excluded to prevent false positives from default values.
     */
    private hasDeprecatedParameters(): string[] | boolean {
        let currentConfig = this.currentConfig
        let deprecatedParameters: string[] = []

        // Only consider parameters explicitly set at the workspace level
        // to prevent false positives from default values or global settings
        for (const parameter in OH_CONFIG_DEPRECATED) {
            if (currentConfig.has(parameter)) {
                let inspectresult = currentConfig.inspect(parameter)
                // Only flag as deprecated if explicitly set at workspace level
                // This prevents false positives from default values set at global/folder level
                if (inspectresult.workspaceValue != undefined) {
                    console.log(
                        `openHAB Extension: Parameter ${parameter} has been recognised as deprecated.\nComplete Parameter Data:\n`
                    )
                    // console.log(JSON.parse(JSON.stringify(inspectresult)))
                    console.log(inspectresult)

                    deprecatedParameters.push(parameter)
                }
            }
        }

        return deprecatedParameters.length != 0 ? deprecatedParameters : false
    }

    /**
     * Show a warning message, when deprecated config values are used
     */
    private showDeprecationWarning() {
        if (this.deprecationWarningShown) {
            return
        }
        this.deprecationWarningShown = true
        const showOutput = 'Show Output'

        return vscode.window
            .showWarningMessage(ConfigManager.DEPRECATION_WARNING_MESSAGE, showOutput)
            .then((result) => {
                // Action based on user input
                if (result != showOutput) {
                    return
                }
                utils.getOutputChannel().show()
            })
    }
}
