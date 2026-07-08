from rest_framework.viewsets import ModelViewSet
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.decorators import api_view, permission_classes, authentication_classes
from rest_framework.response import Response
from django.conf import settings

from .models import Task
from .serializers import TaskSerializer
from .permissions import IsOwner


class TaskViewSet(ModelViewSet):
    queryset = Task.objects.all()
    serializer_class = TaskSerializer
    permission_classes = [IsAuthenticated, IsOwner]

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)
    
    def get_queryset(self):
        return Task.objects.filter(owner=self.request.user)


@api_view(['GET'])
@permission_classes([AllowAny])
@authentication_classes([])
def app_info(request):
    return Response({
        'version': settings.APP_VERSION,
        'author': settings.APP_AUTHOR,
        'app_name': 'Task API'
    })
    