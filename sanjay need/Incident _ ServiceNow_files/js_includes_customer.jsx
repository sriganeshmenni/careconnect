/*! RESOURCE: /scripts/js_includes_customer.js */
/*! RESOURCE: ScrumReleaseImportGroupDialog */
var ScrumReleaseImportGroupDialog = Class.create();
ScrumReleaseImportGroupDialog.prototype = {
   initialize: function () {
      this.setUpFacade();
   },
   
   setUpFacade: function () {
      var dialogClass = window.GlideModal ? GlideModal : GlideDialogWindow;
      this._mstrDlg = new dialogClass("task_window");
      this._mstrDlg.setTitle(getMessage("Add Members From Group"));
      this._mstrDlg.setBody(this.getMarkUp(), false, false);
   },
   setUpEvents: function () {
      var self = this, dialog = this._mstrDlg;
      var okButton = $("ok");
      if (okButton) {
         okButton.on("click", function () {
         var mapData = {};
         if (self.fillDataMap (mapData)) {
            var processor = new GlideAjax("ScrumAjaxAddReleaseTeamMembersProcessor");
            for (var strKey in mapData) {
               processor.addParam(strKey, mapData[strKey]);
            }
            self.showStatus(getMessage("Adding group users..."));
            processor.getXML(function () {
               self.refresh();
               dialog.destroy();
            });
         } else {
            dialog.destroy();
         }
      });
      }
      var cancelButton = $("cancel");
      if (cancelButton) {
      cancelButton.on("click", function () {
         dialog.destroy();
      });
      }
      var okNGButton = $("okNG");
      if (okNGButton) {
      okNGButton.on("click", function () {
         dialog.destroy();
      });
      }
      var cancelNGButton = $("cancelNG");
      if (cancelNGButton) {
      cancelNGButton.on("click", function () {
         dialog.destroy();
      });
      }
   },
   refresh: function(){
      GlideList2.get("scrum_pp_team.scrum_pp_release_team_member.team").refresh();
   },
   getScrumReleaseTeamSysId: function () {
      return g_form.getUniqueValue() + "";
   },
   getUserChosenGroupSysIds: function () {
      return $F('groupId') + ""; 
   },
   showStatus: function (strMessage) {
      $("task_controls").update(strMessage);
   },
   
   display: function(bIsVisible) {
      $("task_window").style.visibility = (bIsVisible ? "visible" : "hidden");
   },
  getRoleIds: function () {
      var arrRoleNames = ["scrum_user", "scrum_admin", "scrum_release_planner", "scrum_sprint_planner", "scrum_story_creator"];
      var arrRoleIds = [];
      var record = new GlideRecord ("sys_user_role");
      record.addQuery ("name", "IN", arrRoleNames.join (","));
      record.query ();
      while (record.next ())
         arrRoleIds.push (record.sys_id + "");
      return arrRoleIds;
  },
  hasScrumRole: function (roleSysId, arrScrumRoleSysIds) {
     for (var index = 0; index < arrScrumRoleSysIds.length; ++index)
        if (arrScrumRoleSysIds[index] == "" + roleSysId)
           return true;
  
     var record = new GlideRecord ("sys_user_role_contains");
     record.addQuery("role", roleSysId);
     record.query ();
     while (record.next())
       if (this.hasScrumRole (record.contains, arrScrumRoleSysIds))
         return true;
     return false;
  },
  getGroupIds: function () {  
     var arrScrumRoleIds = this.getRoleIds ();
     var arrGroupIds = [];
     var record = new GlideRecord ("sys_group_has_role");
     record.query ();
     while (record.next ())
        if (this.hasScrumRole (record.role, arrScrumRoleIds))
           arrGroupIds.push (record.group + "");
     return arrGroupIds;
   },
   
   getGroupInfo: function () {
      var mapGroupInfo = {};
      var arrRoleIds = this.getRoleIds ();
      var arrGroupIds = this.getGroupIds (arrRoleIds);
      var record = new GlideRecord ("sys_user_group");
      record.addQuery("sys_id", "IN", arrGroupIds.join (","));
      record.query ();
      while (record.next ()) {
         var strName = record.name + "";
         var strSysId = record.sys_id + "";
         mapGroupInfo [strName] = {name: strName, sysid: strSysId};
      }
      return mapGroupInfo;
   },
   getMarkUp: function () {
      var groupAjax = new GlideAjax('ScrumUserGroupsAjax');
      groupAjax.addParam('sysparm_name', 'getGroupInfo');
      groupAjax.getXML(this.generateMarkUp.bind(this));
   },
   generateMarkUp: function(response) {
      var mapGroupInfo = {};
      var groupData = response.responseXML.getElementsByTagName("group");
	   var strName, strSysId;
      for (var i = 0; i < groupData.length; i++) {
        strName = groupData[i].getAttribute("name");
        strSysId = groupData[i].getAttribute("sysid");
        mapGroupInfo[strName] = {
          name: strName,
          sysid: strSysId
        };
      }
      var arrGroupNames = [];
      for (var strGroupName in mapGroupInfo) {
        arrGroupNames.push (strGroupName + "");
      }
      arrGroupNames.sort ();
      var strMarkUp = "";
      if (arrGroupNames.length > 0) {
         var strTable = "<div class='row'><div class='form-group'><span class='col-sm-12'><select class='form-control' id='groupId'>";
         for (var nSlot = 0; nSlot < arrGroupNames.length; ++nSlot) {
            strName = arrGroupNames[nSlot];
            strSysId = mapGroupInfo [strName].sysid;
strTable += "<option value='" + strSysId + "'>" + strName + "</option>";
         }
strTable += "</select></span></div></div>";
      
      strMarkUp = "<div id='task_controls'>" + strTable + 
                    "<div style='text-align:right;padding-top:20px;'>" +
"<button id='cancel' class='btn btn-default' type='button'>" + getMessage("Cancel") + "</button>"+
"&nbsp;&nbsp;<button id='ok' class='btn btn-primary' type='button'>" + getMessage("OK") + "</button>" +
"</div></div>";
      } else {
strMarkUp = "<div id='task_controls'><p>No groups with scrum_user role found</p>" +
                        "<div style='text-align: right;padding-top:20px;'>" +
"<button id='cancelNG' class='btn btn-default' type='button'>" + getMessage("Cancel") + "</button>"+
"&nbsp;&nbsp;<button id='okNG' class='btn btn-primary' type='button'>" + getMessage("OK") + "</button>" +
"</div></div>";
      }
      this._mstrDlg.setBody(strMarkUp, false, false);
      this.setUpEvents();
      this.display(true);
   },
   fillDataMap: function (mapData) {
      var strChosenGroupSysId = this.getUserChosenGroupSysIds ();
      if (strChosenGroupSysId) {
         mapData.sysparm_name = "createReleaseTeamMembers";
         mapData.sysparm_sys_id = this.getScrumReleaseTeamSysId ();
         mapData.sysparm_groups = strChosenGroupSysId;
         return true;
      } else {
         return false;
      }
   }
};
/*! RESOURCE: ConnectionUtils */
var ConnectionUtils = {
	getSysConnection: function() {
		var connGR = new GlideRecord("sys_connection");
		connGR.addQuery('active', true);
		connGR.addQuery("connection_alias", g_form.getValue("connection_alias"));
		connGR.addQuery("sys_domain", g_form.getValue("sys_domain"));
		connGR.addQuery("sys_id", "!=", g_form.getUniqueValue());
		connGR.query();
	
		return connGR;
	},
	doConnection: function(verb) {
		if (g_form.getValue("active") == "false") {
			gsftSubmit(null, g_form.getFormElement(), verb);
		}
		var connGR;
		var performOverride = function() {
			connGR.active = false;
			connGR.update();
			gsftSubmit(null, g_form.getFormElement(), verb);
		};
		
		var grConnAlias = new GlideRecord("sys_alias");
		if (grConnAlias.get(g_form.getValue("connection_alias"))) {
			if (grConnAlias.multiple_connections == 'true') {
				gsftSubmit(null, g_form.getFormElement(), verb);
			} else {
				connGR = this.getSysConnection();
				if (connGR.next()) {
					var currName = g_form.getValue("name");
					if (connGR.name.toUpperCase() == currName.toUpperCase()) {
						var uniqueErrMsg = new GwtMessage().getMessage("A connection with {0} name already exists, duplicate connection names are not allowed", currName);
						g_form.addErrorMessage(uniqueErrMsg);
						return false;
					}
					var title = new GwtMessage().getMessage("Confirm inactivation");
var question = new GwtMessage().getMessage("You already have a {0} connection active, {1}.<br/>By making this one active, {2} will become inactive. <br/>Are you sure you want to make {3} the active connection?", connGR.protocol, connGR.name, connGR.name, currName);
					this.confirmOverride(title, question, performOverride);
				} else {
					gsftSubmit(null, g_form.getFormElement(), verb);
				}
			}
		}
	},
	confirmOverride: function(title, question, onPromptComplete) {
		var dialogClass = (window.GlideModal) ? GlideModal : GlideDialogWindow;
		var dialog = new GlideDialogWindow('glide_confirm_basic');
		dialog.setTitle(title);
		dialog.setSize(400, 325);
		dialog.setPreference('title', question);
		dialog.setPreference('onPromptComplete', onPromptComplete);
		dialog.render();
	},
	
};
/*! RESOURCE: PpmIntGroupSprintCreationHandler */
var PpmIntGroupSprintCreationHandler = Class.create({
    initialize: function (gr) {
        this._gr = gr;
		this._isList = (gr.type+""=="GlideList2")||(gr.type+""=="GlideList3");
        this._sysId = this._isList ? this._gr.getChecked() : this._gr.getUniqueValue();
        this._tableName = this._gr.getTableName();
        this._prmErr = [];
    },
	
    showLoadingDialog: function() {
        this.loadingDialog = new GlideDialogWindow("dialog_loading", true, 300);
        this.loadingDialog.setPreference('table', 'loading');
        this.loadingDialog.render();
    },
    hideLoadingDialog: function() {
        this.loadingDialog && this.loadingDialog.destroy();
    },
    showDialog: function () {
		if(this._tableName=='m2m_release_group')
			this.getGroupFromReleaseGroup(this._sysId);
		else
			this.getDefaultDataAndShowDialog();
    },
	
	getDefaultDataAndShowDialog: function(){
		if(!(this._sysId == '')){
(new GlideUI()).clearOutputMessages();
            this.showLoadingDialog();
            this._getDefaultData();
		}else{
            var span = document.createElement('span');
            span.setAttribute('data-type', 'system');
            span.setAttribute('data-text', getMessage('Please select a Group'));
            span.setAttribute('data-duration', '4000');
            span.setAttribute('data-attr-type', 'error');
            var notification  = {xml: span};
            GlideUI.get().fire(new GlideUINotification(notification));
		}
	},
	getGroupFromReleaseGroup: function(releaseGroupIds){
		var ga = new GlideAjax("agile2_AjaxProcessor");
		ga.addParam('sysparm_name', 'getGroupsFromReleaseGroups');
		ga.addParam('sysparm_releasegroups', releaseGroupIds);
        ga.getXML(this._groupCallback.bind(this));
	},
	
	_groupCallback: function (response) {
        var groups = response.responseXML.getElementsByTagName("group");
		var groupIds = '';
		var id;
		for(var i = 0; i < groups.length; i++) {
			id = groups[i].getAttribute("id");
			if(groupIds=='')
				groupIds = id;
			else
				groupIds = groupIds + ',' + id;
		}
		this._sysId = groupIds;
		this.getDefaultDataAndShowDialog();
    },
    showMainDialog: function() {
        this.hideLoadingDialog();
        var dialogClass = window.GlideModal ? GlideModal : GlideDialogWindow;
        this._mstrDlg = new dialogClass("ppm_int_TeamSprintCreationPage");
        var titleMsg = getMessage("Create Sprints");
        this._mstrDlg.setTitle(titleMsg);
        this._mstrDlg.setPreference('sprintCreationHandler', this);
        this._mstrDlg.setPreference('sysparm_nostack', true);
        this._mstrDlg.setPreference('sysparm_start_date', this._defaultStartDate);
        this._mstrDlg.setPreference('sysparm_count', this._defaultCount);
        this._mstrDlg.setPreference('sysparm_duration', this._defultDuration);
        this._mstrDlg.setPreference('sysparm_name', this.defaultName);
		this._mstrDlg.setPreference('focusTrap', true);
        this._mstrDlg.render();
    },
    onSubmit: function () {
        try {
            this.sprintCount = this._getValue('sprint_count');
            this.startDate = this._getValue('start_date');
            this.name = this._getValue('sprint_name');
            this.startAt = this._getValue('sprint_start_count');
            this.duration = this._getValue('sprint_duration');
            if (!this._validate()) {
                return false;
            }
            var ga = new GlideAjax("ppm_int_TeamProcessor");
            ga.addParam('sysparm_name', 'createSprints');
            ga.addParam('sysparm_start_date', this.startDate);
            ga.addParam('sysparm_sysid', this._sysId);
            ga.addParam('sysparm_count', this.sprintCount);
            ga.addParam('sysparm_start_count', this.startAt);
            ga.addParam('sysparm_sprint_name', this.name);
            ga.addParam('sysparm_duration', this.duration);
            this.showLoadingDialog();
            ga.getXML(this.callback.bind(this));
        } catch(err) {
            this._displayErrorDialog();
            console.log(err);
        }
        return false;
    },
    callback: function (response) {
        this.hideLoadingDialog();
        this._mstrDlg.destroy();
        var resp = response.responseXML.getElementsByTagName("result");
        if (resp[0] && resp[0].getAttribute("status") == "success") {
            window.location.reload();
        } else if (resp[0] && resp[0].getAttribute("status") == "hasOverlappingSprints") {
this._hasOverlappingSprints = true;
            if(this._isList)
                this._gr._refreshAjax();
        }else {
            this._displayErrorDialog();
        }
    },
    _displayErrorDialog: function() {
        var dialogClass = window.GlideModal ? GlideModal : GlideDialogWindow;
        this._createError = new dialogClass("ppm_int_error_dialog");
        this._createError.setTitle(getMessage("Error while creating Sprints for Team."));
        this._createError.render();
    },
    _validate: function () {
        this._prmErr = [];
		this.sprintCountLimit = 25;
        var field = '';
        this._removeAllError('ppm_int_TeamSprintCreationPage');
        if (this.name == 'undefined' || this.name.trim() == "") {
            this._prmErr.push(getMessage("Provide name"));
            field = 'sprint_name';
        }
        else if (!this.startAt || isNaN(this.startAt)) {
            this._prmErr.push(getMessage("Provide integer value"));
            field = 'sprint_start_count';
        }
        else if (this.startDate == 'undefined'
                 || this.startDate.trim() == ""
                 || getDateFromFormat(this.startDate, g_user_date_format) == 0) {
            this._prmErr.push(getMessage("Provide valid start date"));
            field = 'start_date';
        }
        else if (!this.duration || isNaN(this.duration)) {
            this._prmErr.push(getMessage("Provide integer value"));
            field = 'sprint_duration';
        }
        else if (!this.sprintCount || isNaN(this.sprintCount)) {
            this._prmErr.push(getMessage("Provide integer value"));
            field = 'sprint_count';
        }
		else if (this.sprintCount > this.sprintCountLimit) {
            this._prmErr.push(formatMessage(getMessage('The total number of sprints should not be more than {0}'), this.sprintCountLimit));
            field = 'sprint_count';
        }
        if (this._prmErr.length > 0) {
            setTimeout("var refocus = document.getElementById('" + field + "');refocus.focus();", 0);
            this._showFieldError(field, this._prmErr[0]);
            return false;
        }
        return true;
    },
    _getValue: function (inptNm) {
        return gel(inptNm).value;
    },
    _getDefaultData: function () {
        var ga = new GlideAjax("ppm_int_TeamProcessor");
        ga.addParam('sysparm_name', 'calculateSprintDefaults');
        ga.addParam('sysparm_sysid', this._sysId);
        ga.getXML(this._defaultDataCallback.bind(this));
    },
    _defaultDataCallback: function (response) {
        var resp = response.responseXML.getElementsByTagName("result");
        if (resp[0]) {
            this._defaultStartDate = resp[0].getAttribute("next_start_date");
            this._defaultCount = resp[0].getAttribute("count");
            this._defultDuration = resp[0].getAttribute("duration");
            this.defaultName = resp[0].getAttribute('name');
        }
        this.showMainDialog();
    },
    _showFieldError: function(groupId,message){
        var $group = $j('#'+groupId+'_group');
        var $helpBlock = $group.find('.help-block');
        if(!$group.hasClass('has-error'))
            $group.addClass('has-error');
        if($helpBlock.css('display')!="inline"){
            $helpBlock.text(message);
            $helpBlock.css('display','inline');
        }
    },
    _removeAllError: function(dialogName){
        $j('#'+dialogName+' .form-group.has-error').each(function(){
            $j(this).removeClass('has-error');
            $j(this).find('.help-block').css('display','none');
        });
    },
    
    type: "PpmIntGroupSprintCreationHandler"
});
/*! RESOURCE: PlannedTaskDateUtil */
var PlannedTaskDateUtil = Class.create();
PlannedTaskDateUtil.prototype = {
    initialize: function(g_form, g_scratchpad) {
        this.g_form = g_form;
        this.g_scratchpad = g_scratchpad;
        var tableName = g_form.getTableName();
        this.dayField = "ni." + tableName + ".durationdur_day";
        this.hourField = "ni." + tableName + ".durationdur_hour";
        this.minuteField = "ni." + tableName + ".durationdur_min";
        this.secondField = "ni." + tableName + ".durationdur_sec";
        this.tableName = tableName;
    },
	
    _showErrorMessage: function(column, message) {
		if (!message && !column) {
			try {
				this._gForm.showFieldMsg(column, message, 'error');
			} catch(e) {}
		}
    },
    setEndDate: function(answer) {
        this.g_scratchpad.flag = true;
        this.g_form.setValue('end_date', answer);
    },
    setDuration: function(answer) {
        this.g_scratchpad.flag = true;
        this.g_form.setValue('duration', answer);
    },
    getStartDate: function() {
        return this.g_form.getValue('start_date');
    },
    getDays: function() {
		var days = this.g_form.getValue(this.dayField);
        return this._getIntValue(days);
    },
    getHours: function() {
		var hours = this.g_form.getValue(this.hourField);
        return this._getIntValue(hours);
    },
    getMinutes: function() {
        var minutes = this.g_form.getValue(this.minuteField);
		return this._getIntValue(minutes);
    },
    getSeconds: function() {
        var seconds = this.g_form.getValue(this.secondField);
		return this._getIntValue(seconds);
    },
	_getIntValue: function(value) {
		var intValue = 0;
		if (value && !isNaN(value))
			intValue = parseInt(value);
		return intValue;
	},
    setDurationHoursAndDays: function() {
        var g_form = this.g_form;
        var days = this.getDays();
        var hours = this.getHours();
        var minutes = this.getMinutes();
        var seconds = this.getSeconds();
        this.g_scratchpad.flag = false;
        if (seconds >= 60) {
minutes += Math.floor(seconds / 60);
			seconds = seconds % 60;
        }
        if (minutes >= 60) {
hours += Math.floor(minutes / 60);
            minutes = minutes % 60;
        }
		if (hours >= 24) {
days += Math.floor(hours / 24);
			hours = hours % 24;
		}
        if (hours < 9)
            hours = "0" + hours;
        if (minutes < 9)
			minutes = "0" + minutes;
        if (seconds < 9)
			seconds = "0" + seconds;
        g_form.setValue(this.dayField, days);
        g_form.setValue(this.hourField, hours);
        g_form.setValue(this.minuteField, minutes);
        g_form.setValue(this.secondField, seconds);
    },
    validateDurationFields: function() {
        var g_form = this.g_form;
        var day = g_form.getValue(this.dayField);
        var hour = g_form.getValue(this.hourField);
        var minute = g_form.getValue(this.minuteField);
        var second = g_form.getValue(this.secondField);
        if (!day || day.trim() == '')
            g_form.setValue(this.dayField, "00");
        if (!hour || hour.trim() == '')
            g_form.setValue(this.hourField, "00");
        if (!minute || minute.trim() == '')
            g_form.setValue(this.minuteField, "00");
        if (!second || second.trim() == '')
            g_form.setValue(this.secondField, "00");
        var startDate = g_form.getValue("start_date");
        if (g_form.getValue("duration") == '')
            g_form.setValue("end_date", g_form.getValue("start_date"));
    },
    handleResponse: function(response, column) {
        if (response && response.responseXML) {
            var result = response.responseXML.getElementsByTagName("result");
            if (result) {
                result = result[0];
                var status = result.getAttribute("status");
                var answer = result.getAttribute("answer");
                if (status == 'error') {
                    var message = result.getAttribute('message');
                    this._showErrorMessage(result.getAttribute("column"), message);
                } else {
                    if (column == 'duration' || column == 'start_date')
                        this.setEndDate(answer);
                    else if (column == 'end_date')
                        this.setDuration(answer);
                }
            }
        }
    },
    calculateDateTime: function(column) {
        var self = this;
        var ga = new GlideAjax('AjaxPlannedTaskDateUtil');
        ga.addParam('sysparm_start_date', this.g_form.getValue('start_date'));
        if (column == 'duration' || column == 'start_date') {
            ga.addParam('sysparm_duration', this.g_form.getValue('duration'));
            ga.addParam('sysparm_name', 'getEndDate');
        } else if (column == 'end_date') {
            ga.addParam('sysparm_end_date', this.g_form.getValue('end_date'));
            ga.addParam('sysparm_name', 'getDuration');
        }
        ga.getXML(function(response) {
            self.handleResponse(response, column);
        });
    },
    calculateEndDateFromDuration: function(control, oldValue, newValue, isLoading, isTemplate) {
        var g_form = this.g_form;
        var g_scratchpad = this.g_scratchpad;
        this.validateDurationFields();
        if (isLoading || g_scratchpad.flag) {
            g_scratchpad.flag = false;
            return;
        }
        var startDate = this.getStartDate();
        var startDateEmpty = !startDate || startDate.trim() === '';
        if (newValue.indexOf("-") > -1 || startDateEmpty)
            return;
        
		this.setDurationHoursAndDays();
        this.calculateDateTime('duration');
    },
    calculateEndDateFromStartDate: function(control, oldValue, newValue, isLoading, isTemplate) {
        var g_form = this.g_form;
        var g_scratchpad = this.g_scratchpad;
        try {
            g_form.hideFieldMsg('start_date');
        } catch (e) {
        }
        if (isLoading || g_scratchpad.flag) {
            g_scratchpad.flag = false;
            return;
        }
        if (newValue == '')
            return;
        this.calculateDateTime('start_date');
    },
    calculateDurationFromEndDate: function(control, oldValue, newValue, isLoading, isTemplate) {
        var g_form = this.g_form;
        var g_scratchpad = this.g_scratchpad;
        var startDateColumn = 'start_date';
        var startDate;
        if (isLoading || g_scratchpad.flag) {
            g_scratchpad.flag = false;
            return;
        }
        startDate = g_form.getValue(startDateColumn);
        this.calculateDateTime('end_date');
    },
    type: "PlannedTaskDateUtil"
};
/*! RESOURCE: Validate Client Script Functions */
function validateFunctionDeclaration(fieldName, functionName) {
    var code = g_form.getValue(fieldName);
    if (code == "")
       return true;
    code = removeCommentsFromClientScript(code);
    var patternString = "function(\\s+)" + functionName + "((\\s+)|\\(|\\[\r\n])";
    var validatePattern = new RegExp(patternString);
    
    if (!validatePattern.test(code)) {
       var msg = new GwtMessage().getMessage('Missing function declaration for') + ' ' + functionName;
       g_form.showErrorBox(fieldName, msg);
       return false;
    }
    return true;
}
function validateNoServerObjectsInClientScript(fieldName) {
    var code = g_form.getValue(fieldName);
    if (code == "")
       return true;
    code = removeCommentsFromClientScript(code);
    
var doubleQuotePattern = /"[^"\r\n]*"/g;
    code = code.replace(doubleQuotePattern,""); 
var singleQuotePattern = /'[^'\r\n]*'/g;
    code = code.replace(singleQuotePattern,"");
    var rc = true;
var gsPattern = /(\s|\W)gs\./;
    if (gsPattern.test(code)) {
       var msg = new GwtMessage().getMessage('The object "gs" should not be used in client scripts.');
       g_form.showErrorBox(fieldName, msg);
       rc = false;
    }
var currentPattern = /(\s|\W)current\./;
    if (currentPattern.test(code)) {
       var msg = new GwtMessage().getMessage('The object "current" should not be used in client scripts.');
       g_form.showErrorBox(fieldName, msg);
       rc = false;
    }
    return rc;    
}
function validateUIScriptIIFEPattern(fieldName, scopeName, scriptName) {
	var code = g_form.getValue(fieldName);
	var rc = true;
	if("global" == scopeName)
		return rc;
	
	code = removeCommentsFromClientScript(code);
	code = removeSpacesFromClientScript(code);
	code = removeNewlinesFromClientScript(code);
	
	var requiredStart =  "var"+scopeName+"="+scopeName+"||{};"+scopeName+"."+scriptName+"=(function(){\"usestrict\";";
	var requiredEnd = "})();";
	
	if(!code.startsWith(requiredStart)) {
		var msg = new GwtMessage().getMessage("Missing closure assignment.");
		g_form.showErrorBox(fieldName,msg);
		rc = false;
	}
	
	if(!code.endsWith(requiredEnd)) {
		var msg = new GwtMessage().getMessage("Missing immediately-invoked function declaration end.");
		g_form.showErrorBox(fieldName,msg);
		rc = false;
	}
	return rc;
}
function validateNotCallingFunction (fieldName, functionName) {
	var code = g_form.getValue(fieldName);
	var rc = true;
	var reg = new RegExp(functionName, "g");
	var matches;
	
	code = removeCommentsFromClientScript(code);
	
	if (code == '')
		return rc;
	
	matches = code.match(reg);
	rc = (matches && (matches.length == 1));
	
	if(!rc) {
		var msg = "Do not explicitly call the " + functionName + " function in your business rule. It will be called automatically at execution time.";
		msg = new GwtMessage().getMessage(msg);
		g_form.showErrorBox(fieldName,msg);
	}
	
	return rc;
}
function removeCommentsFromClientScript(code) {
var pattern1 = /\/\*(.|[\r\n])*?\*\//g;
    code = code.replace(pattern1,""); 
var pattern2 = /\/\/.*/g;
    code = code.replace(pattern2,"");
    return code;
}
function removeSpacesFromClientScript(code) {
var pattern = /\s*/g;
	return code.replace(pattern,"");
}
function removeNewlinesFromClientScript(code) {
var pattern = /[\r\n]*/g;
	return code.replace(pattern,"");
}
/*! RESOURCE: ScrumTaskDialog */
var ScrumTaskDialog = Class.create(GlideDialogWindow, {
    initialize: function () {
		if (typeof g_list != "undefined")
            this.list = g_list;
        else
            this.list = null;
        this.storyID = typeof rowSysId == 'undefined' ? (gel('sys_uniqueValue') ? gel('sys_uniqueValue').value : "") : rowSysId;
        this.setUpFacade();
        this.setUpEvents();
        this.display(true);
        this.checkOKButton();
        this.setWidth(155);
		this.focusFirstSelectElement();
    },
    toggleOKButton: function(visible){
        $("ok").style.display = (visible?"inline":"none");
    },
    setUpFacade: function () {
        GlideDialogWindow.prototype.initialize.call(this, "task_window", false);
        this.setTitle(getMessage("Add Scrum Tasks"));
        var mapCount = this.getTypeCounts();
        this.setBody(this.getMarkUp(mapCount), false, false);
    },
    checkOKButton: function(){
        var visible = false;
        var thisDialog = this;
        this.container.select("select").each(function(elem){
            if (elem.value + "" != "0")
                visible = true;
            if (!elem.onChangeAdded){
                elem.onChangeAdded = true;
                elem.on("change", function(){
                    thisDialog.checkOKButton();
                });
            }
        });
        this.toggleOKButton(visible);
    },
	
	focusFirstSelectElement: function() {
		this.container.select("select")[0].focus();
	},
    getTypeCounts: function() {
        var mapLabel = this.getLabels("rm_scrum_task", "type");
        var mapCount = {};
        for (var strKey in mapLabel) {
            mapCount[strKey] = getPreference("com.snc.sdlc.scrum.pp.tasks." + strKey, 0);
        }
        return mapCount;
    },
    setUpEvents: function () {
        var dialog = this;
        $("ok").on("click", function () {
            var mapTaskData = {};
            if (dialog.fillDataMap(mapTaskData)) {
                var taskProducer = new GlideAjax("ScrumAjaxTaskProducer");
                for (var strKey in mapTaskData) {
                    taskProducer.addParam("sysparm_" + strKey, mapTaskData[strKey]);
                }
                dialog.showStatus("Adding tasks...");
                taskProducer.getXML(function () {
                    dialog.refresh();
                    dialog._onCloseClicked();
                });
            } else {
                dialog._onCloseClicked();
            }
        });
        $("cancel").on("click", function () {
            dialog._onCloseClicked();
        });
    },
    refresh: function(){
        if (this.list)
            this.list.refresh();
        else
            this.reloadList("rm_story.rm_scrum_task.story");
    },
    getSysID: function(){
        return this.storyID;
    },
    fillDataMap: function (mapTaskData) {
        var bTasksRequired = false;
        mapTaskData.name = "createTasks";
        mapTaskData.sys_id = this.getSysID();
        var mapDetails = this.getLabels("rm_scrum_task", "type");
        var arrTaskTypes = [];
        for (var key in mapDetails) {
            arrTaskTypes.push(key);
        }
        for (var nSlot = 0; nSlot < arrTaskTypes.length; ++nSlot) {
            var strTaskType = arrTaskTypes[nSlot];
            var strTaskData = $(strTaskType).getValue();
            mapTaskData[strTaskType] = strTaskData;
            setPreference("com.snc.sdlc.scrum.pp.tasks." + strTaskType, strTaskData);
            if (strTaskData != "0") {
                bTasksRequired = true;
            }
        }
        return bTasksRequired;
    },
    getMarkUp: function (mapCounts) {
        function getSelectMarkUp(strFieldId, nValue) {
            var strMarkUp = "<select id='" + strFieldId + "'>";
            for (var nSlot = 0; nSlot <= 10; nSlot++) {
                if (nValue != 0 && nValue == nSlot) {
strMarkUp += "<option value='" + nSlot + "' + " + "selected='selected'" + ">" + nSlot + "</choice>";
                } else {
strMarkUp += "<option value='" + nSlot + "'>" + nSlot + "</choice>";
                }
            }
strMarkUp += "</select>";
            return strMarkUp;
        } 
        function buildRow(strMessage, strLabel, nValue) {
return "<tr><td><label for='" + strLabel + "'>" + strMessage + "</label></td><td>" + getSelectMarkUp(strLabel, nValue) +"</td></tr>";
        }
        function buildTable(mapDetails, mapCounts) {
            var arrDetails = [];
            for (var strKey in mapDetails) {
                arrDetails.push(strKey + "");
            }
            arrDetails.sort();
            var strBuf = "<table>";
            for (var index = 0; index < arrDetails.length; ++index) {
                var strTitleCase = arrDetails[index].charAt(0).toString().toUpperCase() + arrDetails[index].substring(1);
                var nCount = mapCounts[arrDetails[index]];
                strBuf += buildRow(strTitleCase, arrDetails[index], nCount);
            }
strBuf += "</table>";
            return strBuf;
        }
        var mapLabels = this.getLabels("rm_scrum_task", "type");
        return "<div id='task_controls'>" + buildTable(mapLabels, mapCounts) +
"<button id='ok' type='button'>" + getMessage('OK') + "</button>" +
"<button id='cancel' type='button'>" + getMessage('Cancel') + "</button></div>";
    },
    reloadForm: function () {
        document.location.href = document.location.href;
    },
    reloadList: function (strListName) {
        GlideList2.get(strListName).refresh();
    },
    showStatus: function (strMessage) {
        $("task_controls").update("Loading...");
    },
    display: function(bIsVisible) {
        $("task_window").style.visibility = (bIsVisible ? "visible" : "hidden");
    },
    getLabels: function(strTable, strAttribute) {
        var taskProducer = new GlideAjax("ScrumAjaxTaskProducer");
        taskProducer.addParam("sysparm_name" ,"getLabels");
        taskProducer.addParam("sysparm_table", strTable);
        taskProducer.addParam("sysparm_attribute", strAttribute);
        var result = taskProducer.getXMLWait();
        return this._parseResponse(result);
    },
    _parseResponse: function(resultXML) {
        var jsonStr = resultXML.documentElement.getAttribute("answer");
        var map = (isMSIE7 || isMSIE8) ? eval("(" + jsonStr + ")") : JSON.parse(jsonStr);
        return map;
    }
});
/*! RESOURCE: AssetSetDomainParameters */
function assetSetDomainParameters(gDialog) {
	var ga = new GlideAjax('global.AssetUtilsAJAX');
	ga.addParam('sysparm_name', 'isDomainDataSeparationEnabled');
	ga.getXMLWait();
	if (ga.getAnswer() === 'true') {
		gDialog.setPreference('sysparm_domain', g_form.getValue('sysparm_domain'));
		gDialog.setPreference('sysparm_domain_scope', g_form.getValue('sysparm_domain_scope'));
	}
}
/*! RESOURCE: AddScrumTask */
var AddScrumTask = Class.create();
AddScrumTask.prototype = {
	initialize: function () {
		this.list = (typeof g_list != "undefined") ? g_list : null;
		this.storyID = (typeof rowSysId == 'undefined' || rowSysId == null) ? (gel('sys_uniqueValue') ? gel('sys_uniqueValue').value : "") : rowSysId;
		this.setUpFacade();
		this.setUpEvents();
		this.display(true);
		this.checkOKButton();
		this.focusFirstSelectElement();
	},
	
	toggleOKButton: function(visible) {
		$("ok").style.display = (visible?"inline":"none");
	},
	
	setUpFacade: function () {
		var dialogClass = window.GlideModal ? GlideModal : GlideDialogWindow;
		this.dialog = new dialogClass("task_window");
		this.dialog.setTitle(getMessage("Add Scrum Tasks"));
		this.dialog.setPreference('focusTrap', true);
		var mapCount = this.getTypeCounts();
		this.dialog.setBody(this.getMarkUp(mapCount), false, false);
	},
	
	checkOKButton: function() {
		var visible = false;
		var self = this;
		
		$('task_window').select("select").each(function(elem) {
			if (elem.value + "" != "0") visible = true;
				
			if (!elem.onChangeAdded) {
				elem.onChangeAdded = true;
				
				elem.on("change", function() {
					self.checkOKButton();
				});
			}
		});
		
		this.toggleOKButton(visible);
	},
	
	focusFirstSelectElement: function() {
		$('task_window').select("select")[0].focus();
	},
	
	getTypeCounts: function() {
		var mapLabel = this.getLabels("rm_scrum_task", "type");
		var mapCount = {};
		for (var strKey in mapLabel) {
			mapCount[strKey] = getPreference("com.snc.sdlc.scrum.pp.tasks." + strKey, 0);
		}
		return mapCount;
	},
	
	setUpEvents: function () {
		var self = this, dialog = this.dialog;
		
		$("ok").on("click", function () {
			var mapTaskData = {};
			if (self.fillDataMap(mapTaskData)) {
				var taskProducer = new GlideAjax("ScrumAjaxTaskProducer");
				for (var strKey in mapTaskData) {
					taskProducer.addParam("sysparm_" + encodeURIComponent(strKey), mapTaskData[strKey]);
				}
				
				self.showStatus("Adding tasks...");
				
				taskProducer.getXML(function () {
					self.refresh();
					dialog.destroy();
				});
			} else {
				dialog.destroy();
			}
		});
		$("cancel").on("click", function () {
			dialog.destroy();
		});
	},
	
	refresh: function() {
		if (this.list) this.list.refresh();
			else {
				var tableName = 'rm_story';
				if(g_form)
					tableName = g_form.tableName;
				this.reloadList(tableName + ".rm_scrum_task.story");
			}
		},
	
	getSysID: function() {
		return this.storyID;
	},
	
	fillDataMap: function (mapTaskData) {
		var bTasksRequired = false;
		mapTaskData.name = "createTasks";
		mapTaskData.sys_id = this.getSysID();
		var mapDetails = this.getLabels("rm_scrum_task", "type");
		var arrTaskTypes = [];
		
		for (var key in mapDetails) {
			arrTaskTypes.push(key);
		}
		
		for (var nSlot = 0; nSlot < arrTaskTypes.length; ++nSlot) {
			var strTaskType = arrTaskTypes[nSlot];
			var strTaskData = $(strTaskType).getValue();
			mapTaskData[strTaskType] = strTaskData;
			setPreference("com.snc.sdlc.scrum.pp.tasks." + strTaskType, strTaskData);
			if (strTaskData != "0") {
				bTasksRequired = true;
			}
		}
		
		return bTasksRequired;
	},
	
	getMarkUp: function (mapCounts) {
		function getSelectMarkUp(strFieldId, nValue) {
			var strMarkUp = '<select class="form-control select2" id="' + strFieldId + '" name="' + strFieldId + '">';
			
			for (var nSlot = 0; nSlot <= 10; nSlot++) {
				if (nValue != 0 && nValue == nSlot) {
strMarkUp += '<option value="'+nSlot+'" selected="selected">'+nSlot+'</option>';
				} else {
strMarkUp += '<option value="'+nSlot+'">'+nSlot+'</option>';
				}
			}
			
strMarkUp += "</select>";
			return strMarkUp;
		}
		
		function buildRow(strMessage, nValue) {
			var row = '';
			row += '<div class="row" style="padding-top:10px;">';
			row +=     '<div class="form-group">';
			row +=         '<label class="control-label col-sm-3" for="'+strMessage+'" style="white-space:nowrap;">';
			row +=             strMessage;
row +=         '</label>';
			row +=         '<span class="col-sm-9">';
			row +=             getSelectMarkUp(strMessage, nValue);
row +=         '</span>';
row +=     '</div>';
row += '</div>';
			
			return row;
		}
		
		function buildTable(mapDetails, mapCounts) {
			var arrDetails = [];
			
			for (var strKey in mapDetails) {
				arrDetails.push(strKey + "");
			}
			
			arrDetails.sort();
			var strBuf = '';
			
			for (var index = 0; index < arrDetails.length; ++index) {
				var nCount = mapCounts[arrDetails[index]];
				strBuf += buildRow(arrDetails[index], nCount);
			}
			
			strBuf += '';
			return strBuf;
		}
		
		var mapLabels = this.getLabels("rm_scrum_task", "type");
		return buildTable(mapLabels, mapCounts) + "<div id='task_controls' style='text-align:right;padding-top:20px;'>" +
"<button id='cancel' type='button' class='btn btn-default'>" + getMessage('Cancel') + "</button>" +
"&nbsp;&nbsp;<button id='ok' type='button' class='btn btn-primary'>" + getMessage('OK') + "</button></div>";
	},
	
	reloadForm: function () {
		document.location.href = document.location.href;
	},
	
	reloadList: function (strListName) {
		if(typeof GlideList2 === 'undefined')
			return;
		var list = GlideList2.get(strListName);
		if(list)
			list.refresh();
	},
	
	showStatus: function (strMessage) {
		$("task_controls").update(getMessage('Loading...'));
	},
	
	display: function(bIsVisible) {
		$("task_window").style.visibility = (bIsVisible ? "visible" : "hidden");
	},
	
	getLabels: function(strTable, strAttribute) {
		var taskProducer = new GlideAjax("ScrumAjaxTaskProducer");
		taskProducer.addParam("sysparm_name" ,"getLabels");
		taskProducer.addParam("sysparm_table", strTable);
		taskProducer.addParam("sysparm_attribute", strAttribute);
		var result = taskProducer.getXMLWait();
		return this._parseResponse(result);
	},
	
	_parseResponse: function(resultXML) {
		var jsonStr = resultXML.documentElement.getAttribute("answer");
		var map = JSON.parse(jsonStr);
		return map;
	}
};
/*! RESOURCE: populate_scope_editor_slushbucket */
function populateLeftAndRightScopeEditor(dataLeft, dataRight) {
	slushbucketPopulateHelper(gel('scope_slush_left'), dataLeft);
	slushbucketPopulateHelper(gel('scope_slush_right'), dataRight);
}
function slushbucketPopulateHelper(select, data) {
	select.options.length = 0;
	if(data) {
		var list = data.split('^');
		for (var i = 0; i != list.length; i++) {
			var t = list[i].split(':');
			var label = atob(t[0]);
			var value = atob(t[1]);
			var o = new Option(label, value);
			select.options[select.options.length] = o;
		}
	}
}
function cancel() {
	g_form.fieldChanged('scope_slush', false);
	setTimeout(function() {reloadWindow(self);}, 1);
}
function editScopes() {
	g_form.fieldChanged('scope_slush', false);
	var jsonScopes = {
		"additionalScopes": scope_slush.getValues(scope_slush.getRightSelect()) || [],
		"removedScopes": scope_slush.getValues(scope_slush.getLeftSelect()) || []
	};
	var stringScopes = JSON.stringify(jsonScopes);
	
	var ga = new GlideAjax('AJAXAddScopes');
	ga.addParam('sysparm_name', 'updateScopes');
	ga.addParam('sysparm_scopes', stringScopes);
	ga.addParam('sysparm_oauthEntityId', g_form.getUniqueValue());
	ga.getXML(function(result) {
		g_navigation.reloadWindow();
	});
}
/*! RESOURCE: UpgradePlanProgressViewerUtil */
var UpgradePlanProgressViewerUtil = Class.create();
UpgradePlanProgressViewerUtil.prototype = {
	initialize: function() {
	},
	renderProgressViewer: function(title, progressId) {
		var self = this;
		var dialogClass = window.GlideModal ? GlideModal : GlideDialogWindow;
		var modal = new dialogClass('hierarchical_progress_viewer', false, '40em', '10.5em');
	
		modal.setTitle(title);
		modal.setPreference('sysparm_renderer_execution_id', progressId);
		modal.setPreference('sysparm_button_close', new GwtMessage().getMessage('Close'));
		modal.setPreference('sysparm_renderer_hide_drill_down', true);
	
		modal.on('bodyrendered', function() {
			self.disableModalCloseButton();
		});
	
		modal.on('renderStatus', function(statusObject) {
			self.addResultButtonIfApplicable(statusObject);
			self.addViewDetailsButtonIfApplicable(statusObject, progressId, modal);
		});
	
		modal.on('executionComplete', function() {
			self.updateModalButtons(modal);
		});
	
		modal.render();
	},
	addResultButtonIfApplicable: function(statusObject) {
		if (!this.isUpgradePlanComplete(statusObject))
			return;
		addButtonToProgressFooter(this.createResultButton(statusObject.result.upgradePlanSysId));
	},
	addViewDetailsButtonIfApplicable: function(statusObject, progressId, modal) {
		if (statusObject && statusObject.result && statusObject.result.succeedWithWarning && !$('sysparm_button_view_details') && !modal.title.includes(' - Execution Details'))
			addButtonToProgressFooter(this.createViewDetailsButton(progressId, modal));
	},
	disableModalCloseButton: function() {
		var closeBtn = $('sysparm_button_close');
		if (closeBtn)
			closeBtn.disable();
	},
	isUpgradePlanComplete: function(statusObject) {
		return statusObject && statusObject.result && statusObject.result.upgradePlanSysId && !$('sysparm_button_result_page');
	},
	createResultButton: function(upgradePlanSysId) {
		var resultButton = new Element('button', {
			'id': 'sysparm_button_result_page',
			'type': 'button',
			'class': 'btn btn-default',
			'style': 'margin-left: 5px;'
		}).update(new GwtMessage().getMessage('Go to Upgrade Plan'));
		resultButton.onclick = function() {
			window.location = 'sys_upgrade_plan.do?sys_id=' + upgradePlanSysId;
		};
		return resultButton;
	},
	createViewDetailsButton: function(progressId, modal) {
		var viewDetailsButton = new Element('button', {
			'id': 'sysparm_button_view_details',
			'type': 'button',
			'class': 'btn btn-default',
			'style': 'margin-left: 5px;'
		}).update(new GwtMessage().getMessage('View Details'));
		viewDetailsButton.onclick = function() {
			modal.setPreference('sysparm_renderer_hide_drill_down', false);
			modal.setTitle(modal.title + ' - Execution Details');
			modal.render();
		};
		return viewDetailsButton;
	},
	updateModalButtons: function(modal) {
		var closeBtn = $('sysparm_button_close');
		if (closeBtn) {
			closeBtn.onclick = function() {
				modal.destroy();
				reloadWindow(window);
			};
		}
		var resultBtn = $('sysparm_button_result_page');
		if (resultBtn)
			resultBtn.className += ' btn-primary';
		var viewDetailsBtn = $('sysparm_button_view_details');
		if (viewDetailsBtn)
			viewDetailsBtn.className += ' btn-secondary';
	},
	type: 'UpgradePlanProgressViewerUtil'
};
/*! RESOURCE: UI Action Context Menu */
function showUIActionContext(event) {
   if (!g_user.hasRole("ui_action_admin"))
      return;
   var element = Event.element(event);
   if (element.tagName.toLowerCase() == "span")
      element = element.parentNode;
   var id = element.getAttribute("gsft_id");
   var mcm = new GwtContextMenu('context_menu_action_' + id);
   mcm.clear();
   mcm.addURL(getMessage('Edit UI Action'), "sys_ui_action.do?sys_id=" + id, "gsft_main");
   contextShow(event, mcm.getID(), 500, 0, 0);
   Event.stop(event);
}
addLoadEvent(function() {
   document.on('contextmenu', '.action_context', function (evt, element) {
      showUIActionContext(evt);
   });
});
/*! RESOURCE: AddMembersFromGroup */
var AddMembersFromGroup = Class.create(GlideDialogWindow, {
   initialize: function () {
      this.setUpFacade();
   },
   
   setUpFacade: function () {
      GlideDialogWindow.prototype.initialize.call(this, "task_window", false);
      this.setTitle(getMessage("Add Members From Group"));
      this.setBody(this.getMarkUp(), false, false); 
   },
   setUpEvents: function () {
      var dialog = this;
      var okButton = $("ok");
      if (okButton) {
         okButton.on("click", function () {
         var mapData = {};
         if (dialog.fillDataMap (mapData)) {
            var processor = new GlideAjax("ScrumAjaxAddReleaseTeamMembersProcessor");
            for (var strKey in mapData) {
               processor.addParam(strKey, mapData[strKey]);
            }
            dialog.showStatus(getMessage("Adding group users..."));
            processor.getXML(function () {
               dialog.refresh();
               dialog._onCloseClicked();
            });            
         } else {
            dialog._onCloseClicked();  
         }
      });
      }
      var cancelButton = $("cancel");
      if (cancelButton) {
      cancelButton.on("click", function () {
         dialog._onCloseClicked(); 
      });
      }
      var okNGButton = $("okNG");
      if (okNGButton) {
      okNGButton.on("click", function () {
         dialog._onCloseClicked(); 
      });
      }
      var cancelNGButton = $("cancelNG");
      if (cancelNGButton) {
      cancelNGButton.on("click", function () {
         dialog._onCloseClicked(); 
      });
      }
   },
   refresh: function(){
      GlideList2.get("scrum_pp_team.scrum_pp_release_team_member.team").refresh();
   },
   getScrumReleaseTeamSysId: function () {
      return g_form.getUniqueValue() + "";
   },
   getUserChosenGroupSysIds: function () {
      return $F('groupId') + ""; 
   },
   showStatus: function (strMessage) {
      $("task_controls").update(strMessage);
   },
   
   display: function(bIsVisible) {
      $("task_window").style.visibility = (bIsVisible ? "visible" : "hidden");   
   },
  getRoleIds: function () {
      var arrRoleNames = ["scrum_user", "scrum_admin", "scrum_release_planner", "scrum_sprint_planner", "scrum_story_creator"];
      var arrRoleIds = [];
      var record = new GlideRecord ("sys_user_role");
      record.addQuery ("name", "IN", arrRoleNames.join (","));
      record.query ();
      while (record.next ())
         arrRoleIds.push (record.sys_id + "");
      return arrRoleIds;
  },
  hasScrumRole: function (roleSysId, arrScrumRoleSysIds) {
     for (var index = 0; index < arrScrumRoleSysIds.length; ++index)
        if (arrScrumRoleSysIds[index] == "" + roleSysId)
           return true;
  
     var record = new GlideRecord ("sys_user_role_contains");
     record.addQuery("role", roleSysId);
     record.query ();
     while (record.next())
       if (this.hasScrumRole (record.contains, arrScrumRoleSysIds))
         return true;
     return false;
  },
  getGroupIds: function () {  
     var arrScrumRoleIds = this.getRoleIds ();
     var arrGroupIds = [];
     var record = new GlideRecord ("sys_group_has_role");
     record.query ();
     while (record.next ())
        if (this.hasScrumRole (record.role, arrScrumRoleIds))
           arrGroupIds.push (record.group + "");
     return arrGroupIds;
   },
   
   getGroupInfo: function () {
      var mapGroupInfo = {};
      var arrRoleIds = this.getRoleIds ();
      var arrGroupIds = this.getGroupIds (arrRoleIds);
      var record = new GlideRecord ("sys_user_group");
      record.addQuery("sys_id", "IN", arrGroupIds.join (","));
      record.query ();
      while (record.next ()) {
         var strName = record.name + "";
         var strSysId = record.sys_id + "";
         mapGroupInfo [strName] = {name: strName, sysid: strSysId};
      }
      return mapGroupInfo;
   },
   getMarkUp: function () {
      var groupAjax = new GlideAjax('ScrumUserGroupsAjax');
      groupAjax.addParam('sysparm_name', 'getGroupInfo');
      groupAjax.getXML(this.generateMarkUp.bind(this));
   },
   generateMarkUp: function(response) {
      var mapGroupInfo = {};
      var groupData = response.responseXML.getElementsByTagName("group");
	  var strName, strSysId;
      for (var i = 0; i < groupData.length; i++) {
        strName = groupData[i].getAttribute("name");
        strSysId = groupData[i].getAttribute("sysid");
        mapGroupInfo[strName] = {
          name: strName,
          sysid: strSysId
        };
      }
      var arrGroupNames = [];
      for (var strGroupName in mapGroupInfo) {
        arrGroupNames.push (strGroupName + "");
      }
      arrGroupNames.sort ();
      var strMarkUp = "";
      if (arrGroupNames.length > 0) {
         var strTable = "<table><tr><td><label for='groupId'><select id='groupId'>";
         for (var nSlot = 0; nSlot < arrGroupNames.length; ++nSlot) {
            strName = arrGroupNames[nSlot];
            strSysId = mapGroupInfo [strName].sysid;
strTable += "<option value='" + strSysId + "'>" + strName + "</option>";
         }
strTable += "</select></label></td></tr></table>";
      
      strMarkUp = "<div id='task_controls'>" + strTable + 
                    "<div style='text-align: right;'>" +
"<button id='ok' type='button'>" + getMessage("OK") + "</button>" +
"<button id='cancel' type='button'>" + getMessage("Cancel") + "</button></div></div>";
      } else {
strMarkUp = "<div id='task_controls'><p>No groups with scrum_user role found</p>" +
                        "<div style='text-align: right;'>" +
"<button id='okNG' type='button'>" + getMessage("OK") + "</button>" +
                         "<button id='cancelNG' type='button'>" + getMessage("Cancel") + 
"</button></div></div>";
      }
      this.setBody(strMarkUp, false, false);
      this.setUpEvents();
      this.display(true);
      this.setWidth(180);
   },
   fillDataMap: function (mapData) {
      var strChosenGroupSysId = this.getUserChosenGroupSysIds ();
      if (strChosenGroupSysId) {
         mapData.sysparm_name = "createReleaseTeamMembers";
         mapData.sysparm_sys_id = this.getScrumReleaseTeamSysId ();
         mapData.sysparm_groups = strChosenGroupSysId;
         return true;
      } else {
         return false;
      }
   }
});
/*! RESOURCE: ValidateStartEndDates */
function validateStartEndDate(startDateField, endDateField, processErrorMsg){
	var startDate = g_form.getValue(startDateField);
	var endDate = g_form.getValue(endDateField);
	var format = g_user_date_format;
	if (startDate === "" || endDate === "")
		return true;
	var startDateFormat = getDateFromFormat(startDate, format);
	var endDateFormat = getDateFromFormat(endDate, format);
	
	if (startDateFormat < endDateFormat)
		return true;
	
	if (startDateFormat === 0 || endDateFormat === 0){
		processErrorMsg(new GwtMessage().getMessage("{0} is invalid", g_form.getLabelOf(startDate === 0? startDateField : endDateField)));
		return false;
	}
	if (startDateFormat > endDateFormat){
		processErrorMsg(new GwtMessage().getMessage("{0} must be after {1}", g_form.getLabelOf(endDateField), g_form.getLabelOf(startDateField)));
		return false;
	}
	
	return true;
}
/*! RESOURCE: AddTeamMembers */
var AddTeamMembers = Class.create(GlideDialogWindow, {
   initialize: function () {
      this.setUpFacade();
   },
   
   setUpFacade: function () {
      GlideDialogWindow.prototype.initialize.call(this, "task_window", false);
      this.setTitle(getMessage("Add Team Members"));
      this.setBody(this.getMarkUp(), false, false); 
   },
   setUpEvents: function () {
      var dialog = this;
      var okButton = $("ok");
      if (okButton) {
         okButton.on("click", function () {
         var mapData = {};
         if (dialog.fillDataMap (mapData)) {
            var processor = new GlideAjax("ScrumAjaxAddReleaseTeamMembers2Processor");
            for (var strKey in mapData) {
               processor.addParam(strKey, mapData[strKey]);
            }
            dialog.showStatus(getMessage("Adding team members..."));
            processor.getXML(function () {
               dialog.refresh();
               dialog._onCloseClicked();
            });            
         } else {
            dialog._onCloseClicked();  
         }
      });
      }
      var cancelButton = $("cancel");
      if (cancelButton) {
         cancelButton.on("click", function () {
            dialog._onCloseClicked(); 
      });
      }
      var okNGButton = $("okNG");
      if (okNGButton) {
         okNGButton.on("click", function () {
            dialog._onCloseClicked(); 
      });
      }
      var cancelNGButton = $("cancelNG");
      if (cancelNGButton) {
         cancelNGButton.on("click", function () {
            dialog._onCloseClicked(); 
      });
      }
      
      var teamCombo = $("teamId");
      if (teamCombo) {
         teamCombo.on("change", function (){
            dialog.updateMembers ();
         });
      }
   },
   
   updateMembers: function () {
      var arrMemberInfo = [];
      var teamCombo = $("teamId");
      if (teamCombo) {      
         var strTeamSysId = teamCombo.value;
         var recTeamMember = new GlideRecord ("scrum_pp_release_team_member");
         recTeamMember.addQuery ("team", strTeamSysId);
         recTeamMember.query ();
         while (recTeamMember.next ()) {
            var recSysUser = new GlideRecord ("sys_user");
            recSysUser.addQuery ("sys_id", recTeamMember.name);
            recSysUser.query ();
            var strName = recSysUser.next () ? recSysUser.name : "";
            var strPoints = recTeamMember.default_sprint_points + "";
            arrMemberInfo.push ({name: strName, points: strPoints});
         }
      }
      if (arrMemberInfo.length > 0) {
         var strHtml = "<tr><th style='text-align: left; white-space: nowrap'>" + 
"Member</th><th style='text-align: left; white-space: nowrap'>Sprint Points</th><tr>";
         for (var nSlot = 0; nSlot < arrMemberInfo.length; ++nSlot) {
            var strMemberName = arrMemberInfo[nSlot].name + "";
            var strMemberPoints = arrMemberInfo[nSlot].points + "";
            strHtml += "<tr><td  style='text-align: left; white-space: nowrap'>" + strMemberName + 
"</td><td style='text-align: left; white-space: nowrap'>" + strMemberPoints + "</td></tr>";
         }
         $("memberId").update (strHtml);
      } else {
$("memberId").update ("<tr><td style='font-weight: bold'>"+getMessage("No team members")+"</td></tr>");
      }
   },
   refresh: function(){
      GlideList2.get("scrum_pp_team.scrum_pp_release_team_member.team").refresh();
   },
   getScrumReleaseTeamSysId: function () {
      return g_form.getUniqueValue() + "";
   },
   getUserChosenTeamSysIds: function () {
      return $F('teamId') + ""; 
   },
   showStatus: function (strMessage) {
      $("task_controls").update(strMessage);
   },
   
   display: function(bIsVisible) {
      $("task_window").style.visibility = (bIsVisible ? "visible" : "hidden");   
   },
   getMarkUp: function () {
      var groupAjax = new GlideAjax('ScrumUserGroupsAjax');
      groupAjax.addParam('sysparm_name', 'getTeamInfo');
      groupAjax.addParam('sysparm_scrum_team_sysid', this.getScrumReleaseTeamSysId());
      groupAjax.getXML(this.generateMarkUp.bind(this));
   },
   generateMarkUp: function(response) {
      var mapTeamInfo = {};
      var teamData = response.responseXML.getElementsByTagName("team");
	  var strName, strSysId;
      for (var i = 0; i < teamData.length; i++) {
         strName = teamData[i].getAttribute("name");
         strSysId = teamData[i].getAttribute("sysid");
         mapTeamInfo[strName] = {
            name: strName,
            sysid: strSysId
         };
      }
   
      var arrTeamNames = [];
      for (var strTeamName in mapTeamInfo) {
         arrTeamNames.push (strTeamName + "");
      }
      arrTeamNames.sort ();
      var strMarkUp = "";
      if (arrTeamNames.length > 0) {
var strTable = "<table><tr><td><label for='teamId'>"+getMessage("Team")+"</label>&nbsp;<select id='teamId'>";
         for (var nSlot = 0; nSlot < arrTeamNames.length; ++nSlot) {
            strName = arrTeamNames[nSlot];
            strSysId = mapTeamInfo [strName].sysid;
strTable += "<option value='" + strSysId + "'>" + strName + "</option>";
         }
strTable += "</select></label></td></tr></table>";
var strTable2 = "<table style='width: 100%;'><tr><td style='width: 50%;'></td><td><table id='memberId'></table></td><td style='width: 50%;'></td></tr></table>";
      
         strMarkUp = "<div id='task_controls' style='overflow: auto;>" + strTable + strTable2 + 
"</div><table style='width: 100%'><tr><td style='white-space: nowrap; text-align: right;'><button id='ok' type='button'>" + getMessage("OK") + "</button>" +
"<button id='cancel' type='button'>" + getMessage("Cancel") + "</button></td></tr></table>";
      } else {
strMarkUp = "<div id='task_controls'><p>No release teams found</p>" +
"<table style='width: 100%'><tr><td style='white-space: nowrap; text-align: right;'><button id='okNG' type='button'>" + getMessage("OK") + "</button>" +
"<button id='cancelNG' type='button'>" + getMessage("Cancel") + "</button></td></tr></table></div>";
      }
      this.setBody(strMarkUp, false, false); 
      this.setUpEvents();
      this.display(true);
      this.setWidth(280);
   },
   fillDataMap: function (mapData) {
      var strChosenTeamSysId = this.getUserChosenTeamSysIds ();
      if (strChosenTeamSysId) {
         mapData.sysparm_name = "createReleaseTeamMembers";
         mapData.sysparm_sys_id = this.getScrumReleaseTeamSysId ();
         mapData.sysparm_teams = strChosenTeamSysId;
         return true;
      } else {
         return false;
      }
   }
});
/*! RESOURCE: ScrumAddSprints */
var ScrumAddSprints = Class.create({
    initialize: function(gr) {
        this._gr=gr;
        this._prmNms  = ["spName","spDuration","spStartDate","spStartNum","spNum","_tn","_sys_id"];
        this._dateFN = ["spStartDate"];
        this._refObs = [];
        this._prmVls = [];
        for (var i=0;i<this._prmNms.length;i++) {
            this._prmVls[this._prmNms[i]]="";
        }
        this._prmErr = [];
        var dialogClass = window.GlideModal ? GlideModal : GlideDialogWindow;
        this._crtDlg = new dialogClass("scrum_add_sprints_dialog");
        this._crtDlg.setTitle("Add Sprints");
        this._crtDlg.setPreference("_tn",this._gr.getTableName());
        this._crtDlg.setPreference("_sys_id", (this._gr.getUniqueValue()));
        this._crtDlg.setPreference("handler",this);
    },
    showDialog: function() {
        this._crtDlg.render();
    },
    onSubmit: function() {
        this._readFormValues();
        if (!this._validate()) {
            var errMsg = "Before you submit:";
            for (var i = 0; i < this._prmErr.length; i++) {
                errMsg += "\n * "+this._prmErr[i];
            }
            alert(errMsg);
			$j('#spName').focus();
            return false;
        }
        this._crtDlg.destroy();
        var ga = new GlideAjax("ScrumAddSprintsAjaxProcessor");
        ga.addParam("sysparm_name","checkDuration");
        for (var i = 0; i < this._prmNms.length; i++ ) {
            ga.addParam(this._prmNms[i],this._prmVls[this._prmNms[i]]);
        }
        ga.getXML(this.checkComplete.bind(this));
        return false;
    },
    checkComplete: function(response) {
        var resp = response.responseXML.getElementsByTagName("item");
        if (resp[0].getAttribute("result") == "success") {
            var dialogClass = window.GlideModal ? GlideModal : GlideDialogWindow;
            this._plsWtDlg = new dialogClass("scrum_please_wait");
            this._plsWtDlg.setTitle("Working.  Please wait.");
            this._plsWtDlg.render();
            var ga = new GlideAjax("ScrumAddSprintsAjaxProcessor");
            ga.addParam("sysparm_name","addSprints");
            for (var i = 0; i < this._prmNms.length; i++ ) {
                ga.addParam(this._prmNms[i],this._prmVls[this._prmNms[i]]);
            }
            ga.getXML(this.createComplete.bind(this));
            return false;
        }
        var dialogClass = window.GlideModal ? GlideModal : GlideDialogWindow;
        this._rlsPshDlg = new dialogClass("scrum_release_push_confirm_dialog");
        this._rlsPshDlg.setTitle("Modify Release Dates");
        this._rlsPshDlg.setPreference("handler",this);
        this._rlsPshDlg.render();
    },
    confirmReleasePush: function() {
        this._rlsPshDlg.destroy();
        var dialogClass = window.GlideModal ? GlideModal : GlideDialogWindow;
        this._plsWtDlg = new dialogClass("scrum_please_wait");
        this._plsWtDlg.setTitle("Working.  Please wait.");
        this._plsWtDlg.render();
        var ga = new GlideAjax("ScrumAddSprintsAjaxProcessor");
        ga.addParam("sysparm_name","addSprints");
        for (var i = 0; i < this._prmNms.length; i++ ) {
            ga.addParam(this._prmNms[i],this._prmVls[this._prmNms[i]]);
        }
        ga.getXML(this.createComplete.bind(this));
        return false;
    },
    cancelReleasePush: function(response) {
        this._rlsPshDlg.destroy();
        window.location.reload();
        return false;
    },
    createComplete: function(response) {
        this._plsWtDlg.destroy();
        var resp = response.responseXML.getElementsByTagName("item");
        if (resp[0].getAttribute("result") == "success") {
            this._sprints = response.responseXML.documentElement.getAttribute("answer");
            var dialogClass = window.GlideModal ? GlideModal : GlideDialogWindow;
            this._viewConfirm = new dialogClass("scrum_sprints_view_confirm_dialog");
            this._viewConfirm.setTitle("Sprints Created");
            this._viewConfirm.setPreference("handler",this);
            this._viewConfirm.render();
        }
        else {
            var dialogClass = window.GlideModal ? GlideModal : GlideDialogWindow;
            this._createError = new dialogClass("scrum_error");
            this._createError.setTitle("Error Creating Sprints");
            this._createError.setPreference("handler",this);
            this._createError.render();
        }
    },
    viewConfirmed: function() {
        this._viewConfirm.destroy();
        window.location="rm_sprint_list.do?sysparm_query=numberIN"+this._sprints+"&sysparm_view=scrum";
        return false;
    },
    viewCancelled: function() {
        this._viewConfirm.destroy();
        window.location.reload();
        return false;
    },
    popCal: function(dateFieldId) {
        return new GwtDateTimePicker(dateFieldId,g_user_date_time_format, true);
    },
    _validate: function() {
        var valid = true;
        this._prmErr = [];
        if (this._prmVls["spName"] == "") {
            this._prmErr.push("You must supply a Name");
            valid = false;
        }
        if (this._prmVls["spDuration"] == "" || isNaN(this._prmVls['spDuration'])) {
            this._prmErr.push("You must supply a valid numeric duration");
            valid = false;
        }
        if (this._prmVls["spStartDate"] == "") {
            this._prmErr.push("You must supply a Start Date");
            valid = false;
        }
        if (this._prmVls["spNum"] == "" || isNaN(this._prmVls['spNum'])) {
            this._prmErr.push("You must supply a valid Number of Sprints to create");
            valid = false;
        }
        if (this._prmVls["spStartNum"] == "" || isNaN(this._prmVls['spStartNum'])) {
            this._prmErr.push("You must supply a valid starting number");
            valid = false;
        }
        return valid;
    },
    _readFormValues: function() {
        for (var i=0;i<this._prmNms.length;i++) {
            var frmVl = this._getValue(this._prmNms[i]);
            if ((typeof frmVl === "undefined") || frmVl == "undefined" || frmVl == null || frmVl == "null") {
                frmVl = "";
            }
            this._prmVls[this._prmNms[i]] = frmVl;
        }
    },
    _getValue: function(inptNm) {
        return gel(inptNm).value;
    },
    type: "ScrumAddSprints"
});
/*! RESOURCE: pdb_HighchartsConfigBuilder */
var HighchartsBuilder = {
	getChartConfig: function(chartOptions, tzOffset) {
		var chartTitle = chartOptions.title.text,
			xAxisTitle = chartOptions.xAxis.title.text,
			xAxisCategories = chartOptions.xAxis.categories,
			yAxisTitle = chartOptions.yAxis.title.text,
			series = chartOptions.series;
		this.convertEpochtoMs(xAxisCategories);
		this.formatDataSeries(xAxisCategories, series);
		var config = {
			chart: {
				type: 'area',
				zoomType: 'x'
			},
			credits: {
				enabled: false
			},
			title: {
				text: chartTitle
			},
			xAxis: {
				type: 'datetime',
				title: {
					text: xAxisTitle,
					style: {textTransform: 'capitalize'}
				}
			},
			yAxis: {
				reversedStacks: false,
				title: {
					text: yAxisTitle,
					style: {textTransform: 'capitalize'}
				}
			},
			plotOptions: {
				area: {
					stacking: 'normal'
				},
				series: {
					marker: {
						enabled: true,
						symbol: 'circle',
						radius: 2
					},
					step: 'center'
				}
			},
			tooltip: {
				valueDecimals: 2,
				style: {
					whiteSpace: "wrap",
					width: "200px"
				}
			},
			series: series
		};
var convertedOffset = -1 * (tzOffset/60);
		Highcharts.setOptions({
			lang: {
				thousandsSep: ','
			},
			global: {
				timezoneOffset: convertedOffset
			}
		});
		return config;
	},
    convertEpochtoMs: function(categories) {
		categories.forEach(function(point, index, arr) {
			arr[index] *= 1000;
		});
	},
	formatDataSeries: function(categories, series) {
		series.forEach(function(row, index, arr) {
			arr[index].data.forEach(function(innerRow, innerIndex, innerArr) {
				var value = innerRow;
				if (value == "NaN") {
					value = 0;
				}
			    var xValue = categories[innerIndex];
				innerArr[innerIndex] = [xValue, value];
			});
		});
	}
};
/*! RESOURCE: ScrumCloneReleaseTeamDialog */
var ScrumCloneReleaseTeamDialog = Class.create();
ScrumCloneReleaseTeamDialog.prototype = {
   initialize: function () {
      this.setUpFacade();
   },
   
   setUpFacade: function () {
      var dialogClass = window.GlideModal ? GlideModal : GlideDialogWindow;
      this._mstrDlg = new dialogClass("task_window");
      this._mstrDlg.setTitle(getMessage("Add Team Members"));
      this._mstrDlg.setBody(this.getMarkUp(), false, false);
   },
   setUpEvents: function () {
      var dialog = this._mstrDlg;
	  var _this = this;
      var okButton = $("ok");
      if (okButton) {
         okButton.on("click", function () {
         var mapData = {};
         if (_this.fillDataMap (mapData)) {
            var processor = new GlideAjax("ScrumAjaxAddReleaseTeamMembers2Processor");
            for (var strKey in mapData) {
               processor.addParam(strKey, mapData[strKey]);
            }
            _this.showStatus(getMessage("Adding team members..."));
            processor.getXML(function () {
               _this.refresh();
               dialog.destroy();
            });            
         } else {
            dialog.destroy();
         }
      });
      }
      var cancelButton = $("cancel");
      if (cancelButton) {
         cancelButton.on("click", function () {
            dialog.destroy();
      });
      }
      var okNGButton = $("okNG");
      if (okNGButton) {
         okNGButton.on("click", function () {
            dialog.destroy();
      });
      }
      var cancelNGButton = $("cancelNG");
      if (cancelNGButton) {
         cancelNGButton.on("click", function () {
            dialog.destroy();
      });
      }
      
      var teamCombo = $("teamId");
      if (teamCombo) {
         teamCombo.on("change", function (){
            _this.updateMembers ();
         });
      }
   },
   
   updateMembers: function () {
      var arrMemberInfo = [];
      var teamCombo = $("teamId");
      if (teamCombo) {      
         var strTeamSysId = teamCombo.value;
         var recTeamMember = new GlideRecord ("scrum_pp_release_team_member");
         recTeamMember.addQuery ("team", strTeamSysId);
         recTeamMember.query ();
         while (recTeamMember.next ()) {
            var recSysUser = new GlideRecord ("sys_user");
            recSysUser.addQuery ("sys_id", recTeamMember.name);
            recSysUser.query ();
            var strName = recSysUser.next () ? recSysUser.name : "";
            var strPoints = recTeamMember.default_sprint_points + "";
            arrMemberInfo.push ({name: strName, points: strPoints});
         }
      }
      if (arrMemberInfo.length > 0) {
         var strHtml = "<tr><th style='text-align: left; white-space: nowrap'>" + 
"Member</th><th style='text-align: left; white-space: nowrap'>Sprint Points</th><tr>";
         for (var nSlot = 0; nSlot < arrMemberInfo.length; ++nSlot) {
            var strMemberName = arrMemberInfo[nSlot].name + "";
            var strMemberPoints = arrMemberInfo[nSlot].points + "";
            strHtml += "<tr><td  style='text-align: left; white-space: nowrap'>" + strMemberName + 
"</td><td style='text-align: left; white-space: nowrap'>" + strMemberPoints + "</td></tr>";
         }
         $("memberId").update (strHtml);
      } else {
$("memberId").update ("<tr><td style='font-weight: bold'>"+getMessage("No team members")+"</td></tr>");
      }
   },
   refresh: function(){
      GlideList2.get("scrum_pp_team.scrum_pp_release_team_member.team").refresh();
   },
   getScrumReleaseTeamSysId: function () {
      return g_form.getUniqueValue() + "";
   },
   getUserChosenTeamSysIds: function () {
      return $F('teamId') + ""; 
   },
   showStatus: function (strMessage) {
      $("task_controls").update(strMessage);
   },
   
   display: function(bIsVisible) {
      $("task_window").style.visibility = (bIsVisible ? "visible" : "hidden");   
   },
   getMarkUp: function () {
      var groupAjax = new GlideAjax('ScrumUserGroupsAjax');
      groupAjax.addParam('sysparm_name', 'getTeamInfo');
      groupAjax.addParam('sysparm_scrum_team_sysid', this.getScrumReleaseTeamSysId());
      groupAjax.getXML(this.generateMarkUp.bind(this));
   },
   generateMarkUp: function(response) {
      var mapTeamInfo = {};
      var teamData = response.responseXML.getElementsByTagName("team");
	  var strName, strSysId;
      for (var i = 0; i < teamData.length; i++) {
         strName = teamData[i].getAttribute("name");
         strSysId = teamData[i].getAttribute("sysid");
         mapTeamInfo[strName] = {
            name: strName,
            sysid: strSysId
         };
      }
   
      var arrTeamNames = [];
      for (var strTeamName in mapTeamInfo) {
         arrTeamNames.push (strTeamName + "");
      }
      arrTeamNames.sort ();
      var strMarkUp = "";
      if (arrTeamNames.length > 0) {
var strTable = "<div class='row'><div class='form-group'><label class='col-sm-3 control-label' for='teamId'>"+getMessage("Team")+"</label><span class='col-sm-9'><select class='form-control' id='teamId'>";
         for (var nSlot = 0; nSlot < arrTeamNames.length; ++nSlot) {
            strName = arrTeamNames[nSlot];
            strSysId = mapTeamInfo [strName].sysid;
strTable += "<option value='" + strSysId + "'>" + strName + "</option>";
         }
strTable += "</select></span></div></div>";
var strTable2 = "<div class='row' style='padding-top:10px;'><div id='memberId' class='col-sm-12'></div></div>";
      
         strMarkUp = "<div id='task_controls'>" + strTable + strTable2 +
                     "<div style='text-align:right;padding-top:20px;'>"+
"<button id='cancel' class='btn btn-default' type='button'>" + getMessage("Cancel") + "</button>"+
"&nbsp;&nbsp;<button id='ok' class='btn btn-primary' type='button'>" + getMessage("OK") + "</button>" +
"</div></div>";
      } else {
strMarkUp = "<div id='task_controls'><p>No release teams found</p>" +
                     "<div style='padding-top:20px;text-align:right;'>"+
"<button id='cancelNG' class='btn btn-default' type='button'>" + getMessage("Cancel") + "</button>"+
"&nbsp;&nbsp;<button id='okNG' class='btn btn-primary' type='button'>" + getMessage("OK") + "</button>" +
"</div></div>";
      }
      this._mstrDlg.setBody(strMarkUp, false, false);
      this.setUpEvents();
      this.display(true);
   },
   fillDataMap: function (mapData) {
      var strChosenTeamSysId = this.getUserChosenTeamSysIds ();
      if (strChosenTeamSysId) {
         mapData.sysparm_name = "createReleaseTeamMembers";
         mapData.sysparm_sys_id = this.getScrumReleaseTeamSysId ();
         mapData.sysparm_teams = strChosenTeamSysId;
         return true;
      } else {
         return false;
      }
   }
};
/*! RESOURCE: ActionLayoutItemColorHelper */
var ActionLayoutItemColorHelper = Class.create();
ActionLayoutItemColorHelper.prototype = {
    GROUP_TYPE_SPLIT_BUTTON: "1",
    COLUMN_NAME_COLOR: "color",
    COLUMN_NAME_VARIANT: "variant",
    BUTTON_OPTIONS: [{
            "value": "primary",
            "displayValue": "Primary"
        },
        {
            "value": "primary-positive",
            "displayValue": "Primary positive"
        },
        {
            "value": "primary-negative",
            "displayValue": "Primary negative"
        },
        {
            "value": "secondary",
            "displayValue": "Secondary"
        },
        {
            "value": "secondary-positive",
            "displayValue": "Secondary positive"
        },
        {
            "value": "secondary-negative",
            "displayValue": "Secondary negative"
        },
        {
            "value": "tertiary",
            "displayValue": "Tertiary"
        }
    ],
    MENU_OPTIONS: [{
            "value": "primary",
            "displayValue": "Primary"
        },
        {
            "value": "primary-selection",
            "displayValue": "Primary selection"
        },
        {
            "value": "secondary",
            "displayValue": "Secondary"
        },
        {
            "value": "secondary-selection",
            "displayValue": "Secondary selection"
        },
        {
            "value": "tertiary",
            "displayValue": "Tertiary"
        },
        {
            "value": "tertiary-selection",
            "displayValue": "Tertiary selection"
        }
    ],
    initialize: function() {},
    setButtonOptions: function(fieldName, initialValue) {
        g_form.clearOptions(fieldName);
        this.BUTTON_OPTIONS.forEach(option => {
            g_form.addOption(fieldName, option.value, option.displayValue);
        });
        if (initialValue && this.BUTTON_OPTIONS.find(option => option.value === initialValue)) {
            g_form.setValue(fieldName, initialValue);
        }
    },
    setDropdownOptions: function(fieldName, initialValue) {
        g_form.clearOptions(fieldName);
        this.MENU_OPTIONS.forEach(option => {
            g_form.addOption(fieldName, option.value, option.displayValue);
        });
        if (initialValue && this.MENU_OPTIONS.find(option => option.value === initialValue)) {
            g_form.setValue(fieldName, initialValue);
        }
    },
    loadVariantOptions: function(layoutItemSysId, initialValue) {
        var layoutItem = new GlideRecord("sys_ux_form_action_layout_item");
        layoutItem.get(layoutItemSysId);
        if (layoutItem.getValue("item_type") === "action") {
            this.setButtonOptions(this.COLUMN_NAME_VARIANT, initialValue);
        } else {
            var layoutGroup = new GlideRecord('sys_ux_form_action_layout_group');
            layoutGroup.get(layoutItem.getValue("layout_group"));
            if (layoutGroup.getValue("type") === this.GROUP_TYPE_SPLIT_BUTTON) {
                this.setButtonOptions(this.COLUMN_NAME_VARIANT, initialValue);
            } else {
                this.setDropdownOptions(this.COLUMN_NAME_VARIANT, initialValue);
            }
        }
    },
    loadColorOptions: function(initialValue) {
        if (g_form.getValue("item_type") === "action") {
            this.setButtonOptions(this.COLUMN_NAME_COLOR, initialValue);
        } else {
            var gr = new GlideRecord('sys_ux_form_action_layout_group');
            gr.get(g_form.getValue("layout_group"));
            if (gr.getValue("type") === this.GROUP_TYPE_SPLIT_BUTTON) {
                this.setButtonOptions(this.COLUMN_NAME_COLOR, initialValue);
            } else {
                this.setDropdownOptions(this.COLUMN_NAME_COLOR, initialValue);
            }
        }
    },
    handleActionItemTypeChange: function(itemType) {
        if (itemType === "action") {
            this.setButtonOptions(this.COLUMN_NAME_COLOR);
        }
		if (itemType === "group") {
            g_form.clearOptions(this.COLUMN_NAME_COLOR);
        }
    },
    handleActionItemGroupChange: function(layoutGroupSysId) {
        var gr = new GlideRecord('sys_ux_form_action_layout_group');
        gr.get(layoutGroupSysId);
        if (gr.getValue("type") === this.GROUP_TYPE_SPLIT_BUTTON) {
            this.setButtonOptions(this.COLUMN_NAME_COLOR);
        } else {
            this.setDropdownOptions(this.COLUMN_NAME_COLOR);
        }
    },
    type: "ActionLayoutItemColorHelper"
};
/*! RESOURCE: ScrumAdjustRankHandler */
var ScrumAdjustRankHandler = Class.create({
    initialize: function (gr) {
        this._gr = gr;
    },
	
    showLoadingDialog: function() {
        this.loadingDialog = new GlideDialogWindow("dialog_loading", true, 300);
        this.loadingDialog.setPreference('table', 'loading');
        this.loadingDialog.render();
    },
    hideLoadingDialog: function() {
        this.loadingDialog && this.loadingDialog.destroy();
    },
    showProductDialog: function () {
		this._context = 'product';
        var dialogClass = window.GlideModal ? GlideModal : GlideDialogWindow;
        this._mstrDlg = new dialogClass("scrum_adjust_rank_dialog");
        var titleMsg = getMessage("Select Product");
        this._mstrDlg.setTitle(titleMsg);
        this._mstrDlg.setPreference('handler', this);
        this._mstrDlg.setPreference('sysparam_reference_table','cmdb_application_product_model');
        this._mstrDlg.setPreference('sysparam_query','active=true');
        this._mstrDlg.setPreference('sysparam_field_label', getMessage('Product'));
        this._mstrDlg.render();
    },
	
    showGroupDialog: function () {
		this._context = 'group';
        var dialogClass = window.GlideModal ? GlideModal : GlideDialogWindow;
        this._mstrDlg = new dialogClass("scrum_adjust_rank_dialog");
        var titleMsg = getMessage("Select Group");
        this._mstrDlg.setTitle(titleMsg);
        this._mstrDlg.setPreference('handler', this);
        this._mstrDlg.setPreference('sysparam_reference_table','sys_user_group');
        this._mstrDlg.setPreference('sysparam_query','active=true^typeLIKE1bff3b1493030200ea933007f67ffb6d^EQ');
        this._mstrDlg.setPreference('sysparam_field_label', getMessage('Group'));
        this._mstrDlg.render();
    },
	
    adjustOverallRank: function () {
		this._context = 'overall';
		this._contextId = -1;
        try {
            var ga = new GlideAjax("agile2_AjaxProcessor");
            ga.addParam('sysparm_name', 'compactStoryRanks');
            ga.addParam('sysparm_context', this._context);
            ga.addParam('sysparm_context_id', this._contextId);
            this.showLoadingDialog();
            ga.getXML(this.callback.bind(this));
        } catch(err) {
            this._displayErrorDialog();
            console.log(err);
        }
    },
	
    onSubmit: function () {
        try {
            if (!this._validate()) {
                return false;
            }
            var ga = new GlideAjax("agile2_AjaxProcessor");
            ga.addParam('sysparm_name', 'compactStoryRanks');
            ga.addParam('sysparm_context', this._context);
            ga.addParam('sysparm_context_id', this._contextId);
            this.showLoadingDialog();
            ga.getXML(this.callback.bind(this));
        } catch(err) {
            this._displayErrorDialog();
            console.log(err);
        }
        return false;
    },
    callback: function (response) {
        this.hideLoadingDialog();
		if(this._mstrDlg)
			this._mstrDlg.destroy();
        var resp = response.responseXML.getElementsByTagName("result");
        if (resp[0] && resp[0].getAttribute("status") == "success") {
            window.location.reload();
        } else if (resp[0] && resp[0].getAttribute("status") == "no_data"){
            this._displayNotification(getMessage("Didn't find any story with rank. Please rank the stories first and perform this action"));
        } else {
            this._displayErrorDialog();
        }
    },
    _displayErrorDialog: function() {
        var dialogClass = window.GlideModal ? GlideModal : GlideDialogWindow;
        this._createError = new dialogClass("ppm_int_error_dialog");
        this._createError.setTitle(getMessage("Error while adjusting ranks for Stories."));
        this._createError.render();
    },
    _displayNotification: function(msg) {
		var span = document.createElement('span');
		span.setAttribute('data-type', 'info');
		span.setAttribute('data-text', msg);
		span.setAttribute('data-duration', '4000');
		var notification  = {xml: span};
		GlideUI.get().fire(new GlideUINotification(notification));
    },
    _validate: function () {
		if (this._context == 'product')
			this._contextId = this._getValue('cmdb_application_product_model_ref');
		if (this._context == 'group')
			this._contextId = this._getValue('sys_user_group_ref');
		
        if ( typeof this._contextId == 'undefined' || this._contextId.trim() == '') {
            var errMsg;
			if (this._context == 'product')
				errMsg = getMessage('Product field cannot be empty');
			if (this._context == 'group')
				errMsg = getMessage('Group field cannot be empty');
            this._showFieldError('ref_rank_field',errMsg);
            return false;
        }
        else
            return true;
    },
    _getValue: function (inptNm) {
        return gel(inptNm).value;
    },
    _showFieldError: function(groupId,message){
        var $group = $j('#'+groupId);
        var $helpBlock = $group.find('.help-block');
        if(!$group.hasClass('has-error'))
            $group.addClass('has-error');
        if($helpBlock.css('display')!="inline"){
            $helpBlock.text(message);
            $helpBlock.css('display','inline');
        }
		var elem;
		if (this._context == 'product')
			elem = gel("sys_display.cmdb_application_product_model_ref");
		else if (this._context == 'group')
			elem = gel("sys_display.sys_user_group_ref");
		if(elem)
			elem.focus();
    },
    
    type: "ScrumAdjustRankHandler"
});
/*! RESOURCE: /scripts/lib/jquery/jquery_clean.js */
(function() {
	if (!window.jQuery)
		return;
	if (!window.$j_glide)
		window.$j = jQuery.noConflict();
	if (window.$j_glide && jQuery != window.$j_glide) {
		if (window.$j_glide)
		jQuery.noConflict(true);
		window.$j = window.$j_glide;
	}
})();
;
;
