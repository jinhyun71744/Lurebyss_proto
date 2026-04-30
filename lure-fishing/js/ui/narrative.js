const Narrative = {
	initialized: false,
	container: null,
	toastRoot: null,

	init(container) {
		if (this.initialized || !container) {
			return;
		}
		this.initialized = true;
		this.container = container;

		const toastRoot = document.createElement("div");
		toastRoot.className = "toast-root";
		container.appendChild(toastRoot);
		this.toastRoot = toastRoot;
	},

	toast(message) {
		if (!this.initialized || !this.toastRoot) {
			return;
		}
		const toast = document.createElement("div");
		toast.className = "toast";
		toast.textContent = message;
		this.toastRoot.appendChild(toast);

		requestAnimationFrame(() => {
			toast.classList.add("is-visible");
		});

		setTimeout(() => {
			toast.classList.remove("is-visible");
			setTimeout(() => {
				toast.remove();
			}, 300);
		}, 3000);
	},
};

export default Narrative;
