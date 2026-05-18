// ------------------------------------------------------
// charts.js — Stats Charts
// ------------------------------------------------------
// Displays meal calorie trends and BMI health data
// Fetches data from the database via /stats endpoint
// ------------------------------------------------------

document.addEventListener("DOMContentLoaded", async () => {
	const calorieCanvas = document.getElementById("chart-calories-trend");
	const bmiCanvas = document.getElementById("chart-bmi");

	if (!calorieCanvas || !bmiCanvas) {
		console.warn(
			"Stats chart elements not found. Skipping chart initialization.",
		);
		return;
	}

	const calorieCtx = calorieCanvas.getContext("2d");
	const bmiCtx = bmiCanvas.getContext("2d");

	let calorieChart = null;
	let bmiChart = null;

	// Fetch data from the backend
	async function initializeCharts() {
		try {
			const response = await fetch("/stats/");

			if (!response.ok) {
				const body = await response.text();
				console.error(
					"Failed to fetch /stats/",
					response.status,
					response.statusText,
					body,
				);
				return;
			}

			const data = await response.json();

			if (!data.entries || !data.bmi) {
				console.error("Invalid data structure from /stats/", data);
				return;
			}

			// Extract calorie data
			const calorieEntries = data.entries;
			const calorieLabels = calorieEntries.map((row) => {
				const date = new Date(row.log_date);
				return date.toLocaleDateString(undefined, {
					year: "numeric",
					month: "2-digit",
					day: "2-digit",
				});
			});
			const calorieValues = calorieEntries.map(
				(row) => row.total_calories,
			);

			// Extract BMI data (first user result)
			const bmiData = data.bmi[0];
			const userBMI = bmiData ? bmiData.calculated_bmi : null;

			// Create calorie trend chart
			calorieChart = new Chart(calorieCtx, {
				type: "bar",
				data: {
					labels: calorieLabels,
					datasets: [
						{
							label: "Total Calories Consumed",
							data: calorieValues,
							borderWidth: 1,
							backgroundColor: "rgba(54, 162, 235, 0.6)",
							borderColor: "rgba(54, 162, 235, 1)",
						},
					],
				},
				options: {
					scales: {
						y: {
							beginAtZero: true,
							title: {
								display: true,
								text: "Calories (kcal)",
							},
						},
						x: {
							title: {
								display: true,
								text: "Date",
							},
						},
					},
				},
			});

			// Create BMI chart
			bmiChart = new Chart(bmiCtx, {
				type: "bar",
				data: {
					labels: ["BMI"],
					datasets: [
						{
							type: "scatter",
							label: "Your BMI",
							data: userBMI ? [{ x: userBMI, y: "BMI" }] : [],
							backgroundColor: "rgb(0, 0, 0)",
							borderColor: "rgb(0, 0, 0)",
							pointRadius: 20,
							pointStyle: "crossRot",
							pointBorderWidth: 3,
							showLine: false,
						},
						{
							label: "Underweight",
							data: [18.4],
							backgroundColor: "rgba(100, 181, 246, 0.6)",
						},
						{
							label: "Healthy",
							data: [4.5],
							backgroundColor: "rgba(71, 223, 41, 0.6)",
						},
						{
							label: "Overweight",
							data: [4.5],
							backgroundColor: "rgba(236, 240, 13, 0.6)",
						},
						{
							label: "Class I Obesity",
							data: [10],
							backgroundColor: "rgba(240, 169, 16, 0.6)",
						},
						{
							label: "Class II Obesity",
							data: [10],
							backgroundColor: "rgba(241, 32, 25, 0.6)",
						},
					],
				},
				options: {
					indexAxis: "y",
					scales: {
						x: {
							stacked: true,
							beginAtZero: false,
							min: 12.5,
							title: {
								display: true,
								text: "Value",
							},
						},
						y: {
							stacked: true,
						},
					},
					plugins: {
						stacked100: { enable: true },
						tooltip: {
							filter: (tooltipItem) =>
								tooltipItem.dataset.type === "scatter",
						},
					},
				},
			});
		} catch (error) {
			console.error("Error fetching chart data:", error);
		}
	}

	// Initialize charts on page load
	await initializeCharts();
});
