document.addEventListener("DOMContentLoaded", () => {
	// Dashboard section navigation
	const buttons = document.querySelectorAll(".nav-btn[data-section]");
	const sections = document.querySelectorAll(".dash-section");

	buttons.forEach((button) => {
		button.addEventListener("click", () => {
			const target = button.dataset.section;

			sections.forEach((section) => {
				section.hidden = true;
			});

			buttons.forEach((btn) => {
				btn.classList.remove("active");
				btn.removeAttribute("aria-current");
			});

			const selected = document.querySelector(`#section-${target}`);

			if (selected) {
				selected.hidden = false;
				button.classList.add("active");
				button.setAttribute("aria-current", "page");
			}
		});
	});

	// Exercise: Cardio / Strength toggle
	const cardioBtn = document.getElementById("toggle-cardio");
	const strengthBtn = document.getElementById("toggle-strength");
	const cardioFields = document.getElementById("cardio-fields");
	const strengthFields = document.getElementById("strength-fields");
	const exerciseCategoryInput = document.getElementById("exercise-category");

	if (cardioBtn && strengthBtn && cardioFields && strengthFields) {
		cardioBtn.addEventListener("click", (event) => {
			event.preventDefault();
			cardioBtn.classList.add("active");
			strengthBtn.classList.remove("active");
			cardioFields.hidden = false;
			strengthFields.hidden = true;
			if (exerciseCategoryInput) exerciseCategoryInput.value = "cardio";
		});

		strengthBtn.addEventListener("click", (event) => {
			event.preventDefault();
			strengthBtn.classList.add("active");
			cardioBtn.classList.remove("active");
			cardioFields.hidden = true;
			strengthFields.hidden = false;
			if (exerciseCategoryInput) exerciseCategoryInput.value = "strength";
		});
	}

	const activityTypeSelect = document.getElementById("ex-type");
	if (activityTypeSelect && cardioFields && strengthFields) {
		activityTypeSelect.addEventListener("change", () => {
			const selectedOption =
				activityTypeSelect.options[activityTypeSelect.selectedIndex];
			const category = selectedOption?.dataset.tab;
			if (category === "strength") {
				strengthBtn?.classList.add("active");
				cardioBtn?.classList.remove("active");
				cardioFields.hidden = true;
				strengthFields.hidden = false;
				if (exerciseCategoryInput)
					exerciseCategoryInput.value = "strength";
			} else if (category === "cardio") {
				cardioBtn?.classList.add("active");
				strengthBtn?.classList.remove("active");
				cardioFields.hidden = false;
				strengthFields.hidden = true;
				if (exerciseCategoryInput)
					exerciseCategoryInput.value = "cardio";
			}
		});
	}

	// Diet: Log Meal / Add Custom Food toggle
	const logMealTab = document.getElementById("tab-log-meal");
	const customFoodTab = document.getElementById("tab-custom-food");
	const logMealPanel = document.getElementById("panel-log-meal");
	const customFoodPanel = document.getElementById("panel-custom-food");

	if (logMealTab && customFoodTab && logMealPanel && customFoodPanel) {
		logMealTab.addEventListener("click", () => {
			logMealTab.classList.add("active");
			customFoodTab.classList.remove("active");
			logMealPanel.style.display = "block";
			customFoodPanel.style.display = "none";
		});

		customFoodTab.addEventListener("click", () => {
			customFoodTab.classList.add("active");
			logMealTab.classList.remove("active");
			logMealPanel.style.display = "none";
			customFoodPanel.style.display = "block";
		});
	}

	// Stats: Period buttons
	const periodButtons = document.querySelectorAll(".period-btn");

	if (periodButtons.length) {
		periodButtons.forEach((btn) => {
			btn.addEventListener("click", () => {
				periodButtons.forEach((b) => b.classList.remove("active"));
				btn.classList.add("active");

				const period = btn.textContent.trim().toLowerCase();
				console.log("Selected period:", period);
			});
		});
	}

	// Social: Feed / Communities toggle
	const socialFeedTab = document.getElementById("tab-social-feed");
	const communitiesTab = document.getElementById("tab-communities");
	const socialFeedPanel = document.getElementById("panel-social-feed");
	const communitiesPanel = document.getElementById("panel-communities");

	if (
		socialFeedTab &&
		communitiesTab &&
		socialFeedPanel &&
		communitiesPanel
	) {
		socialFeedTab.addEventListener("click", () => {
			socialFeedTab.classList.add("active");
			communitiesTab.classList.remove("active");
			socialFeedPanel.style.display = "block";
			communitiesPanel.style.display = "none";
		});

		communitiesTab.addEventListener("click", () => {
			communitiesTab.classList.add("active");
			socialFeedTab.classList.remove("active");
			socialFeedPanel.style.display = "none";
			communitiesPanel.style.display = "block";
		});
	}

	// Social: Feed filters
	const feedFilters = document.querySelectorAll(".feed-filter");
	const socialFeed = document.getElementById("social-feed");

	if (feedFilters.length && socialFeed) {
		feedFilters.forEach((filterBtn) => {
			filterBtn.addEventListener("click", () => {
				feedFilters.forEach((btn) => btn.classList.remove("active"));
				filterBtn.classList.add("active");

				const filter = filterBtn.dataset.filter;

				if (filter === "all") {
					socialFeed.innerHTML = `<div class="empty-state">No social posts yet. Share a workout to start your feed.</div>`;
				}

				if (filter === "following") {
					socialFeed.innerHTML = `<div class="empty-state">No posts from people you follow yet.</div>`;
				}

				if (filter === "mine") {
					socialFeed.innerHTML = `<div class="empty-state">You have not shared any posts yet.</div>`;
				}
			});
		});
	}

	// Social: Share workout button
	const createPostBtn = document.getElementById("create-post-btn");
	const shareWorkoutForm = document.getElementById("share-workout-form");
	const postContent = document.getElementById("post-content");

	if (createPostBtn && shareWorkoutForm) {
		createPostBtn.addEventListener("click", () => {
			shareWorkoutForm.style.display =
				shareWorkoutForm.style.display === "none" ? "block" : "none";
		});
	}

	if (shareWorkoutForm && postContent && socialFeed) {
		shareWorkoutForm.addEventListener("submit", async (event) => {
			event.preventDefault();

			const formData = new FormData(shareWorkoutForm);
			const content = (formData.get("content") || "").trim();
			if (!content) return;

			try {
				await fetch(shareWorkoutForm.action, {
					method: "POST",
					body: new URLSearchParams(formData),
				});

				postContent.value = "";
				shareWorkoutForm.style.display = "none";
				// Reload to show the newly created post (server renders posts into the dashboard)
				location.reload();
			} catch (err) {
				console.error("Failed to create post:", err);
				alert("Failed to create post. Please try again.");
			}
		});
	}

	// Communities: Create / Join form toggles + active state
	const createCommunityBtn = document.getElementById("create-community-btn");
	const joinCommunityBtn = document.getElementById("join-community-btn");
	const createCommunityForm = document.getElementById(
		"create-community-form",
	);
	const joinCommunityForm = document.getElementById("join-community-form");

	if (
		createCommunityBtn &&
		joinCommunityBtn &&
		createCommunityForm &&
		joinCommunityForm
	) {
		createCommunityBtn.addEventListener("click", () => {
			// show correct form
			createCommunityForm.style.display = "block";
			joinCommunityForm.style.display = "none";

			// fix button styling
			createCommunityBtn.classList.add("active");
			joinCommunityBtn.classList.remove("active");
		});

		joinCommunityBtn.addEventListener("click", () => {
			// show correct form
			joinCommunityForm.style.display = "block";
			createCommunityForm.style.display = "none";

			// fix button styling
			joinCommunityBtn.classList.add("active");
			createCommunityBtn.classList.remove("active");
		});
	}

	// Social: Create community demo
	const communityNameInput = document.getElementById("community-name");
	const communitiesList = document.getElementById("communities-list");

	if (createCommunityForm && communityNameInput && communitiesList) {
		createCommunityForm.addEventListener("submit", (event) => {
			event.preventDefault();

			const communityName = communityNameInput.value.trim();

			if (!communityName) return;

			communitiesList.innerHTML = `
        <div class="community-card">
          <strong>${communityName}</strong>
          <p>Community created successfully.</p>
        </div>
      `;

			communityNameInput.value = "";
		});
	}
});
