document.addEventListener("DOMContentLoaded", () => {
	const themeSelect = document.getElementById("theme");

	if (!themeSelect) return;

	// Load saved theme
	const savedTheme = localStorage.getItem("theme");

	if (savedTheme === "dark") {
		document.body.classList.add("dark-theme");
		themeSelect.value = "dark";
	} else {
		document.body.classList.remove("dark-theme");
		themeSelect.value = "light";
	}

	// Handle theme changes
	themeSelect.addEventListener("change", () => {
		const selectedTheme = themeSelect.value;

		if (selectedTheme === "dark") {
			document.body.classList.add("dark-theme");
		} else {
			document.body.classList.remove("dark-theme");
		}

		localStorage.setItem("theme", selectedTheme);
	});
});