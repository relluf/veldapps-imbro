define(["../GldSeriesCsv"], function(GldSeriesCsv) {
	return {
		id: GldSeriesCsv.PROFILE,
		papa: GldSeriesCsv.PAPA_OPTIONS,
		match(input, done, fail) {
			if(typeof input === "string") {
				done(GldSeriesCsv.isGldSeriesText(input));
			} else if(input && input.text instanceof Function) {
				input.text().then(text => done(GldSeriesCsv.isGldSeriesText(text)), fail);
			} else {
				done(false);
			}
		},
		interpret(ctx, csv, done, fail) {
			try {
				const resource = ctx.resource || {};
				done(GldSeriesCsv.parse(csv, resource.name || resource.uri));
			} catch(error) {
				fail(error);
			}
		}
	};
});
