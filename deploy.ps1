cd E:\W2WW\Projects\Zyro\commerce-website
cmd /c npm run build
cd E:\W2WW\Projects\Zyro\frontend
cmd /c npm run build:ca
cd E:\W2WW\Projects\Zyro
robocopy commerce-website\dist deploy\demo6 /E /IS /IT /PURGE /XD deploy\demo6\ca /XF deploy\demo6\web.config
robocopy frontend\dist deploy\demo6\ca /E /IS /IT /PURGE /XF deploy\demo6\ca\web.config
exit 0
