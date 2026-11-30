import { Thing } from './Thing'

export class Binding {

    constructor(
        private name: string,
        private members: Thing[]
    ) {
    }

    public get treeItemType(): string {
        return 'binding'
    }

    public get label(): string {
        return this.name
    }

    public get id(): string {
        return this.name
    }

    public get things(): Thing[] {
        return this.members
    }

    public static groupThings(things: Thing[]): Binding[] {
        const bindings = new Map<string, Thing[]>()

        things.forEach(thing => {
            const members = bindings.get(thing.binding) || []
            members.push(thing)
            bindings.set(thing.binding, members)
        })

        return Array.from(bindings, ([name, members]) => new Binding(name, members))
    }
}
