import { flushSync, mount, unmount } from "svelte";
import MultiOptionSelect, { type Option } from "./components/multiOptionSelect.svelte";

export default async function multiOptionSelect(options: { title?: string, options?: Option[] }) {
	let element = flushSync(() => mount(MultiOptionSelect, { target: document.body }));
	try {
		return await element.prompt(options);
	} finally {
		unmount(element);
	}
}