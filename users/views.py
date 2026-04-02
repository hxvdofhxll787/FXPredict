from django.http import HttpResponse
from django.shortcuts import render
from django.template.loader import get_template

def login_user(request):
    return HttpResponse("login")

def logout_user(request):
    return HttpResponse("login")

def test_template(request):
    template = get_template('registration/activation_email.html')
    return HttpResponse(template.render({}))